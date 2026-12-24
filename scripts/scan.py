from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import pypdfium2 as p,subprocess,io,os
files=sorted(Path('參考書籍').glob('*.pdf'))
docs={}
def convert(args):
 i,n=args
 dest=Path('tmp/pdfs/%d-%03d.txt'%(i,n))
 if i not in docs: docs[i]=p.PdfDocument(files[i])
 page=docs[i][n-1]
 img=page.render(scale=1750/page.get_size()[1],grayscale=True).to_pil()
 buf=io.BytesIO()
 img.save(buf,format='PPM')
 result=subprocess.run(['tesseract','stdin','stdout','--tessdata-dir','tmp','-l','chi_tra_vert','--psm','5'],input=buf.getvalue(),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,check=True)
 dest.write_text(result.stdout.decode().replace(' ','').replace('\n\n','\n'))
 page.close()
if __name__=='__main__':
 Path('tmp/pdfs').mkdir(parents=True,exist_ok=True)
 jobs=[(i,j+1) for i in [6,4,3,1,5,2,0] for j in range(len(p.PdfDocument(files[i])))]
 jobs.sort(key=lambda q:q[1]>24)
 with ProcessPoolExecutor(max_workers=13) as pool:
  for k,r in enumerate(pool.map(convert,jobs)):
   if k%100==0:print(k,flush=True)
