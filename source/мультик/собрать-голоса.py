from pathlib import Path
import json, subprocess, base64
p=Path(__file__).parent
story=json.loads((p/'сценарий.json').read_text())
for shot in story:
    cursor=1.1
    cues=[]
    for i,(who,text) in enumerate(shot['lines']):
        name=f"{shot['id']}-{i}"
        aiff=p/(name+'.aiff'); mp3=p/(name+'.mp3')
        rate={'a':'176','b':'186','robot':'153'}[who]
        subprocess.run(['/usr/bin/say','-v','Milena','-r',rate,'-o',str(aiff),text],check=True)
        pitch={'a':.92,'b':1.04,'robot':.70}[who]
        fx=f'asetrate=22050*{pitch},aresample=44100,atempo={1/pitch},highpass=f=90,lowpass=f=6500,volume=0.85'
        if who=='robot': fx+=',aecho=0.6:0.6:45:0.18'
        subprocess.run(['/opt/homebrew/bin/ffmpeg','-y','-loglevel','error','-i',str(aiff),'-af',fx,'-codec:a','libmp3lame','-b:a','80k',str(mp3)],check=True)
        duration=float(subprocess.check_output(['/opt/homebrew/bin/ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(mp3)]))
        cues.append(dict(who=who,text=text,at=cursor,duration=duration,audio='data:audio/mpeg;base64,'+base64.b64encode(mp3.read_bytes()).decode()))
        cursor+=duration+.85
        aiff.unlink()
    shot['cues']=cues
    shot['duration']=max(shot['min'],cursor+1)
(p/'голоса.json').write_text(json.dumps(story,ensure_ascii=False,separators=(',',':')))
print('Готово:',len(story),'сцен,',sum(len(s['cues']) for s in story),'реплик,',round(sum(s['duration'] for s in story)), 'секунд')
