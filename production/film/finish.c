// 1920 x 816, full-range RGB. Film finishing only, never linked into the game.
#include <stdint.h>
#include <math.h>

enum { W = 1920, H = 816, D = 8, X = W/D, Y = H/D };
static inline float clip(float value) { return fminf(1.f, fmaxf(0.f, value)); }
static inline uint8_t byte(float f) { return (uint8_t)(255*clip(f)+.5f); }
static inline float luminance(const uint8_t *p) {
    return (54*p[0]+183*p[1]+19*p[2])*(1.f/(255*256));
}

// Only the brightest practicals should spill. Use a small, separable filter.
static void spread(float light[Y][X], uint8_t *p) {
    float temp[Y][X] = {0};
    for (int y=0; y<H; y++) {
        for (int x=0; x<W; x++, p+=3) {
            const float hot = clip((luminance(p)-.819f)*5.52f);
            temp[y/D][x/D] += hot*hot/(D*D);
        }
    }
    const float k[5] = {.2294f,.1949f,.1197f,.0530f,.0177f};
    for (int y=0; y<Y; y++)
        for (int x=0; x<X; x++) {
            float sum=temp[y][x]*k[0];
            for (int j=1; j<5; j++) {
                if (x>=j) sum+=temp[y][x-j]*k[j];
                if (x+j<X) sum+=temp[y][x+j]*k[j];
            }
            light[y][x]=sum;
        }
    for (int x=0; x<X; x++) {
        for (int y=0; y<Y; y++) {
            float sum=light[y][x]*k[0];
            for (int j=1; j<5; j++) {
                if (y>=j) sum+=light[y-j][x]*k[j];
                if (y+j<Y) sum+=light[y+j][x]*k[j];
            }
            temp[y][x]=sum;
        }
    }
    for (int y=0; y<Y; y++)
        for (int x=0; x<X; x++) light[y][x]=temp[y][x];
}

void finish(uint8_t *p, uint32_t frame, float fade, float saturation, float lift, float warm) {
    float light[Y][X];
    const int picture=saturation>0;
    if (picture) spread(light,p);
    uint32_t seed=frame*1640531527u;
    for (int y=0; y<H; y++) {
        const float v=(y+.5f)*2/H-1;
        const int sy=y/D, ny=sy+1<Y?sy+1:sy;
        const float fy=(float)(y%D)/D;
        for (int x=0; x<W; x++,p+=3) {
            const float l=luminance(p);
            const float r=p[0]*(1.f/255), g=p[1]*(1.f/255), b=p[2]*(1.f/255);
            // Neutral, finer than one 4:2:0 chroma sample. Keep the deepest sky clean.
            seed=1664525u*seed+1013904223u;
            float noise=(((seed>>24)&255)+((seed>>16)&255)+((seed>>8)&255)-382.5f);
            float grain=noise*(.000012f+.000036f*(4*l*(1-l)));
            if (!picture) {
                p[0]=byte(fade*(r+grain));p[1]=byte(fade*(g+grain));p[2]=byte(fade*(b+grain));
                continue;
            }
            int sx=x/D,nx=sx+1<X?sx+1:sx;
            float fx=(float)(x%D)/D;
            float spill=(1-fy)*((1-fx)*light[sy][sx]+fx*light[sy][nx])
                         +fy*((1-fx)*light[ny][sx]+fx*light[ny][nx]);
            float u=(x+.5f)*2/W-1;
            float edge=.71f*u*u+.43f*v*v;
            float gate=1-.123f*edge*edge;
            float range=l*(1-l);
            float tone=l+.008f+range*(.365f*(l-.422f)+lift)-.024f*l*l;
            float balance=range*(warm+.104f*(l-.415f));
            float bloom=spill*(1-l)*.134f;
            float base=tone*gate+grain;
            float chroma=saturation*gate;
            p[0]=byte(fade*(base+(r-l)*chroma+bloom+balance));
            p[1]=byte(fade*(base+(g-l)*chroma+.582f*bloom+.074f*balance));
            p[2]=byte(fade*(base+(b-l)*chroma+.254f*bloom-.82f*balance));
        }
    }
}
