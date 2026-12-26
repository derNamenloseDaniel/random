import subprocess,sys,os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
src,out=sys.argv[1],sys.argv[2]
LAT="U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-200A,U+2013-2014,U+2018-201E,U+2020-2022,U+2026,U+202F,U+2030,U+2032-2033,U+2039-203A,U+20AC,U+2122,U+2190-2193,U+2212,U+2248,U+2260,U+2264-2265"
EXT="U+0100-0130,U+0132-0151,U+0154-024F,U+0259,U+0300-0304,U+0306-030C,U+0323,U+0326-0328,U+0331,U+1E00-1EFF,U+20AB,U+2116"
CYR="U+0400-045F,U+0490-0491,U+04B0-04B1"
for st,f in (("",'nunito__Nunito_wght.ttf'),("-italic",'nunito__Nunito-Italic_wght.ttf')):
    t=TTFont(os.path.join(src,f)); t=instancer.instantiateVariableFont(t,{"wght":(400,1000)}); p=os.path.join(out,"_tmp.ttf"); t.save(p)
    for n,u in (("latin",LAT),("ext",EXT),("cyrillic",CYR)):
        o=os.path.join(out,f"nunito-{n}{st}.woff2")
        subset.main([p,f"--unicodes={u}","--flavor=woff2",f"--output-file={o}","--layout-features=kern,mark,mkmk,ccmp,locl,liga,ordn,frac,case","--name-IDs=0,1,2,3,4,5,6,13,14"]); print(o,os.path.getsize(o))
    os.remove(p)
