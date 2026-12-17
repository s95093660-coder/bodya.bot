# Нейроголос Microsoft через edge-tts (через прокси контейнера, с повторами). python3 etts.py <голос> <текст> <out.mp3> [rate] [pitch]
import asyncio, ssl, os, sys, time, edge_tts, edge_tts.communicate as C
C.SSL_CTX = ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
async def main(voice, text, out, rate='+0%', pitch='+0Hz'):
    px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=px).save(out)
for k in range(40):
    try: asyncio.run(main(*sys.argv[1:])); break
    except Exception as e: print('retry', k, type(e).__name__, file=sys.stderr); time.sleep(min(20 + k * 5, 60))
else: sys.exit(1)
