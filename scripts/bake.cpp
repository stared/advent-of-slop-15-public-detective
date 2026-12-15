// Offline vertex irradiance baker. Run from repository root after scripts/geometry.mjs.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <thread>
#include <vector>
using namespace std;
struct P {
 float x,y,z;
 float operator[](int i)const{return i==0?x:i==1?y:z;}
 P operator+(P b)const{return {x+b.x,y+b.y,z+b.z};}
 P operator-(P b)const{return {x-b.x,y-b.y,z-b.z};}
 P operator*(float f)const{return {x*f,y*f,z*f};}
 float dot(P b)const{return x*b.x+y*b.y+z*b.z;}
 P cross(P b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 P unit()const{return *this*(1.f/sqrtf(dot(*this)+1e-20f));}
};
struct Tri{P a,b,c;};
struct Node{
 P l{100,100,100},h{-100,-100,-100};
 int i,j,left=-1,right=-1;
 void expand(P p){l={min(l.x,p.x),min(l.y,p.y),min(l.z,p.z)};h={max(h.x,p.x),max(h.y,p.y),max(h.z,p.z)};}
};
vector<Tri> mesh;
vector<Node> tree;
int split(int i,int j){
 int k=tree.size();tree.emplace_back();
 auto &n=tree[k];n.i=i;n.j=j;
 for(int m=i;m<j;m++){n.expand(mesh[m].a);n.expand(mesh[m].b);n.expand(mesh[m].c);}
 if(j-i>6){
  auto d=n.h-n.l;
  int a=d.x>d.y?0:1;if(d.z>d[a])a=2;
  int mid=(i+j)/2;
  nth_element(mesh.begin()+i,mesh.begin()+mid,mesh.begin()+j,[a](Tri p,Tri q){return (p.a+p.b+p.c)[a]<(q.a+q.b+q.c)[a];});
  n.left=split(i,mid);n.right=split(mid,j);
 }
 return k;
}
bool blocked(P p,P v){
 P inv={1/(v.x+1e-15f),1/(v.y+1e-15f),1/(v.z+1e-15f)};
 int stack[64]={0},count=1;
 while(count){
  auto &n=tree[stack[--count]];
  float lo=0,hi=.9995;
  for(int a=0;a<3;a++){
   float x=(n.l[a]-p[a])*inv[a],y=(n.h[a]-p[a])*inv[a];
   lo=max(lo,min(x,y));hi=min(hi,max(x,y));
  }
  if(lo>hi)continue;
  if(n.left>=0){stack[count++]=n.left;stack[count++]=n.right;continue;}
  for(int j=n.i;j<n.j;j++){
   auto &t=mesh[j];P h=v.cross(t.c),s=p-t.a;
   float det=t.b.dot(h);if(fabs(det)<1e-10)continue;
   float u=s.dot(h)/det;if(u<0||u>1)continue;
   P q=s.cross(t.b);float w=v.dot(q)/det;if(w<0||w+u>1)continue;
   float dist=t.c.dot(q)/det;if(dist>1e-5&&dist<.9995)return true;
  }
 }
 return false;
}
struct Sample{P p,n;};
struct RGB{unsigned char r,g,b;};
int main(){
 FILE *file=fopen("/tmp/flat-mesh.bin","rb");if(!file)return 1;
 unsigned nt,nv;fread(&nt,4,1,file);fread(&nv,4,1,file);
 mesh.resize(nt);fread(mesh.data(),sizeof(Tri),nt,file);
 vector<Sample> samples(nv);fread(samples.data(),sizeof(Sample),nv,file);
 tree.reserve(nt*2);split(0,nt);
 for(auto &t:mesh){t.b=t.b-t.a;t.c=t.c-t.a;}
 atomic<int> cursor{0};vector<RGB> colors(nv*2);vector<thread> pool;
 for(unsigned th=0;th<max(2u,thread::hardware_concurrency());th++)pool.emplace_back([&]{
  for(int i;(i=cursor++)<nv;){
   auto [p,n]=samples[i];p=p+n*.001;
   P result{.009,.013,.021}, lamps{};
   if(p.z>0&&p.x>-2.202&&p.x<2.202&&p.y>0&&p.y<2.851&&p.z<4.401){
    unsigned seed=i+57;
    auto r=[&](){seed=seed*1664525u+1013904223u;return (seed>>8)/16777216.f;};
    const int N=20;
    for(int j=0;j<N;j++){
     float u=(j+.5f)/N,w=fmod(j*.618034+.2,1.);
     P* energy=&result;
     auto direct=[&](P target,P light,float size){
      P a=target-p;float d=a.dot(a);
      float cosine=n.dot(a)/sqrtf(d+1e-6f);
      if(cosine>0&&!blocked(p,a))*energy=*energy+light*(cosine/(d+size)/N);
     };
     direct({-2.27f,.84f+u*1.57f,.06f+w*1.8f},{1.45,2.95,4.35},.87);
     direct({-2.06f+u*.88f,.81f+1.59f*w,-.08f},{1.1,1.82,2.9},.8);
     energy=&lamps;
     if(p.y<1.997)direct({-.84f+u*1.7f,1.984f,.192f+w*.064f},{1.04,.544,.227},.132);
     if(p.y<1.255)direct({-.67f+.07f*u,1.247f,.385f+.07f*w},{.24,.115,.049},.085);
     if(p.z>1.3f)direct({1.17f+u*.094f,1.498f,4.0f+w*.12f},{.69,.314,.121},.32);
     P dir=(n+P{r()*2-1,r()*2-1,r()*2-1}.unit()).unit();
     if(!blocked(p,dir*.41f)){
       const float ao=(.82f+.18f*dir.y)/N;
       result=result+P{.042,.065,.112}*ao;
       lamps=lamps+P{.125,.089,.057}*ao;
     }
    }
   }
   auto encode=[](float f){return (unsigned char)roundf(127.5*sqrtf(min(f,4.f)));};
   colors[2*i]={encode(result.x),encode(result.y),encode(result.z)};
   colors[2*i+1]={encode(lamps.x),encode(lamps.y),encode(lamps.z)};
  }
 });
 for(auto &t:pool)t.join();
 FILE *out=fopen("src/light.bin","wb");fwrite(colors.data(),sizeof(RGB),nv*2,out);fclose(out);
}
