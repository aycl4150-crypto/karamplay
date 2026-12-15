"""Yerel katalog aktarımı. Python 3, internet ve YouTube Data API v3 anahtarı gerekir.
Anahtar kaydedilmez. Bilinmeyen yayıncılar kullanıcı onayı olmadan eklenmez.
"""
import json, re, pathlib, urllib.request, urllib.parse, getpass, time, unicodedata, html
ROOT=pathlib.Path(__file__).resolve().parent
P=ROOT/'library.json'
DATA=json.loads(P.read_text(encoding='utf-8'))
KEY=''
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD',s.casefold().replace('ı','i')) if not unicodedata.combining(c) and c.isalnum())
def get(url, **params):
    if params: url+='?'+urllib.parse.urlencode(params)
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'KaramPlayCatalog/1.0'}),timeout=35) as r: return json.load(r)
def api(endpoint,**params): return get('https://www.googleapis.com/youtube/v3/'+endpoint,key=KEY,**params)
def pages(endpoint,**params):
    while True:
        r=api(endpoint,maxResults=50,**params);yield from r.get('items',[])
        if not r.get('nextPageToken'):break
        params['pageToken']=r['nextPageToken']
def save():
    tmp=P.with_suffix('.tmp');tmp.write_text(json.dumps(DATA,ensure_ascii=False,indent=2),encoding='utf-8');tmp.replace(P)
def metadata(d):
    rows=get('https://api.tvmaze.com/search/shows',q=d[0]); matches=[x['show'] for x in rows if norm(x['show']['name'])==norm(d[0]) and ((x['show'].get('network') or {}).get('country') or {}).get('code')=='TR']
    if len(matches)!=1:return
    show=matches[0]; im=(show.get('image') or {}).get('original');
    if im and (not d[6] or d[0]=='Erkenci Kuş'):
        folder=ROOT/'covers';folder.mkdir(exist_ok=True);name=norm(d[0])+'.jpg';target=folder/name
        with urllib.request.urlopen(im,timeout=30) as r:
            if not r.headers.get('Content-Type','').startswith('image/'):raise ValueError('Afiş değil')
            b=r.read(10_000_001)
            if len(b)>10_000_000:raise ValueError('Afiş çok büyük')
        target.write_bytes(b);d[6]='covers/'+name
    # TVmaze bölüm listesi, özellikle yeniden çevrimlerde veya eksik arşivlerde
    # kesin toplam olarak varsayılmaz; kaynakta görülen sayı kullanıcıya sunulur.
    eps=get('https://api.tvmaze.com/shows/'+str(show['id'])+'/episodes')
    if d[2] is None and eps:
        print('TVmaze bölüm sayısı adayı:',len(eps),'|',show.get('url'))
        if input('Toplam olarak onayla? [e/H] ').lower()=='e':d[2]=len(eps);d[8]=show.get('status')=='Ended'
    if not d[7] and show.get('summary'):
        # İngilizce özetleri Türkçe gibi göstermemek için sadece kaynak bağlantısı saklanır.
        print('Konu özeti kaynağı:',show.get('url'))
def candidate(d):
    url=d[5] or '';pid=d[4]
    if pid:return pid
    if 'youtube.com/channel/' in url:
        cid=url.split('/channel/')[1].split('/')[0]; rows=api('channels',part='contentDetails',id=cid).get('items',[])
    elif 'youtube.com/@' in url:
        handle=url.split('/@')[1].split('/')[0];rows=api('channels',part='contentDetails',forHandle=handle).get('items',[])
    else:rows=[]
    if rows:return rows[0]['contentDetails']['relatedPlaylists']['uploads']
    results=api('search',part='snippet',type='playlist',q=d[0]+' tüm bölümler',maxResults=8,regionCode='TR').get('items',[])
    for i,r in enumerate(results,1):print(i,r['snippet']['title'],'|',r['snippet']['channelTitle'],'| https://www.youtube.com/playlist?list='+r['id']['playlistId'])
    answer=input('Resmî yayıncı listesinin numarası (yoksa Enter): ').strip()
    if answer.isdigit() and 1<=int(answer)<=len(results):
        pid=results[int(answer)-1]['id']['playlistId'];d[4]=pid;return pid
    return None
def duration(s):
    m=re.fullmatch(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?',s)
    return sum(int(v or 0)*w for v,w in zip(m.groups(),[3600,60,1])) if m else 0
def transfer(d,pid):
    candidates={}
    for row in pages('playlistItems',part='snippet',playlistId=pid):
        s=row['snippet'];title=s['title'];vid=s.get('resourceId',{}).get('videoId','')
        if not re.fullmatch(r'[\w-]{11}',vid):continue
        # Bölüm başlığında dizi adı ve bölüm numarası olmalı, klipler elenir.
        if norm(d[0]) not in norm(title):continue
        if re.search(r'fragman|özet|sahne|part\s*\d|teaser|shorts|ön izleme|tanıtım',title,re.I):continue
        m=re.search(r'(\d+)\s*\.?\s*bölüm|bölüm\s*[:.-]?\s*(\d+)',title,re.I)
        if not m:continue
        n=int(m.group(1) or m.group(2))
        if n<1 or (d[2] and n>d[2]):continue
        candidates[vid]=n
    vids=list(candidates)
    for i in range(0,len(vids),50):
        for v in api('videos',part='status,contentDetails',id=','.join(vids[i:i+50])).get('items',[]):
            st=v['status'];cd=v['contentDetails'];rr=cd.get('regionRestriction',{})
            if st.get('privacyStatus')!='public' or not st.get('embeddable') or duration(cd.get('duration',''))<1200 or 'TR' in rr.get('blocked',[]) or ('allowed' in rr and 'TR' not in rr['allowed']):continue
            n=str(candidates[v['id']]);d[3].setdefault(n,v['id'])
        save()
if __name__=='__main__':
    print('KaramPlay katalog aktarımı. API anahtarı GitHub’a yüklenmez. Ctrl+C ile çıkabilirsiniz.')
    KEY=getpass.getpass('YouTube Data API v3 anahtarı (yalnızca afiş için boş bırak): ').strip()
    for i,d in enumerate(DATA,1):
        print(f'\n{i}/{len(DATA)} {d[0]} — {len(d[3])}/{d[2] or "?"}')
        try:metadata(d);save()
        except Exception as e:print('Afiş/metadata alınamadı:',type(e).__name__)
        if KEY:
            try:
                pid=candidate(d)
                if pid:transfer(d,pid);save()
            except Exception as e:print('YouTube aktarımı başarısız:',type(e).__name__);print('Kota veya bağlantı durumunu kontrol edin.');break
        print('Kaydedildi:',len(d[3]),'bağlantı');time.sleep(.6)
    print('Sonuç library.json ve varsa covers klasöründe. Eksikler otomatik olarak tamamlanmış sayılmaz.')
