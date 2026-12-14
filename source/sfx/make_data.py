import subprocess, base64, json, os
S='/home/claude/dl/impact'
pick={'wood':('footstep_wood',5),'carpet':('footstep_carpet',5),'cane':('impactWood_light',5),'soft':('impactSoft_medium',5),
'softH':('impactSoft_heavy',3),'thud':('impactWood_heavy',3),'punch':('impactPunch_heavy',2),'glass':('impactGlass_light',5),
'plate':('impactPlate_light',2),'tick':('impactGeneric_light',3),'plank':('impactPlank_medium',2)}
out={}; tot=0
for k,(b,n) in pick.items():
  out[k]=[]
  for i in range(n):
    src=f'{S}/{b}_{i:03d}.ogg'; dst=f'enc/{k}{i}.mp3'
    subprocess.run(['ffmpeg','-y','-v','error','-i',src,'-ac','1','-ar','32000','-af','silenceremove=start_periods=1:start_threshold=-50dB,afade=t=out:st=0:d=0.001'.replace(',afade=t=out:st=0:d=0.001',''),'-b:a','64k',dst],check=True)
    d=open(dst,'rb').read(); tot+=len(d); out[k].append(base64.b64encode(d).decode())
open('/mnt/project-files/karadakaeru/sfx/sfx_data.js','w').write('// Kenney "Impact Sounds" (CC0 1.0, www.kenney.nl) を mono mp3 にしたもの\nexport const SND = '+json.dumps(out)+';\n')
print(tot, os.path.getsize('/mnt/project-files/karadakaeru/sfx/sfx_data.js'))
