#!/bin/zsh
# meshes every car side by side (four at a time) and joins them: ./pack-cars.sh <tmp dir> [only these keys]
t=${1:?}; mkdir -p $t; all=(R S 3 X Y C M G H W V P); todo=(${@:2}); [[ ${#todo} -eq 0 ]] && todo=($all)
printf '%s\n' $todo | xargs -P 4 -I{} node tesla.mjs {} $t/{}.car
node -e "const fs=require('fs'),k='$all'.split(' '),a=[],b=[];for(const n of k){const d=fs.readFileSync('$t/'+n+'.car');const nv=d.readUInt32LE(0),ni=d.readUInt32LE(4),p=x=>(x+3)&~3,l=8+p(nv*6)*2+p(nv*2)+p(ni*2);a.push(d.subarray(0,l));b.push(d.subarray(l));}fs.writeFileSync('packed/slim/cars.bin',Buffer.concat([...a,...b]));console.log('cars.bin',fs.statSync('packed/slim/cars.bin').size)"
