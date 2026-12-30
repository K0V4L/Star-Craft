"""Portrety pilotów z PixelLab (tryb pixen, 1 generacja za portret) i arkusz data/pilots.png.
Użycie: python3 art/pilots.py plan | rob [id ...] | arkusz
Obrazy trafiają do FOLDER; gotowe pliki są pomijane, więc pracę można wznowić. Klucz API dokłada środowisko."""
import base64, json, os, sys, time, urllib.request, urllib.error
API, FOLDER = 'https://api.pixellab.ai/v2', '/mnt/project-files/pogranicze-piloci/galeria'
W, H, COLS = 112, 128, 10
STYLE = ('Detailed pixel art character portrait, 1990s space trading game, head and shoulders close-up, three-quarter view, '
         'looking off to the side, dramatic key light from upper left, cool cyan rim light, rich shading, dark spaceship interior background. ')
# id: [ziarno, opis]; kolejność w arkuszu = kolejność tutaj, nowe dopisywać na końcu swojego typu (js/pilot.js trzyma id)
P = {
 'c1': [2, 'Human: weathered freighter captain in her fifties, silver braid, scar through one eyebrow, worn brown leather flight jacket, wry half smile'],
 'c2': [1, 'Human: grizzled bounty hunter man in his forties, broken nose, dark stubble, black coat with armored collar, cold stare'],
 'c3': [1, 'Human: young ace fighter pilot woman, short teal hair, freckles, plain orange flight suit, cocky grin'],
 'c4': [1, 'Human: elderly asteroid miner man, thick white beard, soot on cheeks, goggles pushed up on forehead, tired kind eyes'],
 'c5': [1, 'Human: stern Black female naval officer, tight bun, navy uniform with plain gold epaulettes, raised chin'],
 'c6': [1, 'Human: cheerful heavy-set Black trader man, colorful scarf, gold earring, laughing'],
 'c7': [1, 'Human: pirate queen, wild red curls, black eyepatch, fur collar, wide menacing grin'],
 'c8': [1, 'Human: calm East Asian veteran pilot man, greying temples, thin moustache, simple grey flight suit, serene look'],
 'c9': [1, 'Human: South Asian racing pilot woman, long dark ponytail, headset with microphone, yellow jacket, determined look'],
 'c10': [1, 'Human: desert pilot man, sand colored headscarf, short black beard, sun weathered brown skin, squinting eyes'],
 'c11': [1, 'Human: handsome rugged starfighter pilot man in his thirties, short brown hair, light stubble, strong jaw, dark blue flight jacket with grey fur collar, confident smile'],
 'h1': [1, 'Alien humanoid: elegant pilot with blue skin, ridged forehead, long pointed ears, large amber eyes, ornate metallic neck rings, curious look'],
 'h2': [1, 'Alien humanoid: green reptilian trader, scaled skin, yellow slit pupils, head crest, rich purple robe, sly toothy smile'],
 'h3': [1, 'Alien humanoid: crimson skinned warrior woman, small horns, black facial markings, white dreadlocks, bronze armor, fierce look'],
 'h4': [1, 'Alien humanoid: feline pilot with tawny fur, tufted ears, green eyes, scarred muzzle, brown leather jacket, confident smirk'],
 'h5': [1, 'Alien humanoid: pale violet skinned mystic, very tall smooth skull, four small black eyes, silver collar and dark hooded robe, enigmatic look'],
 'h6': [1, 'Alien humanoid: amphibian woman ambassador, glossy turquoise skin with orange spots, webbed frill instead of hair, huge dark eyes, pearl white high collar coat, gentle smile'],
 'h7': [1, 'Alien humanoid: avian mercenary, dark indigo feathers, curved golden beak, sharp orange eyes, feather crest swept back, battered olive flight vest, proud stare'],
 'h8': [1, 'Alien humanoid: broad desert dweller man, sandy orange skin with bony brow plates, two curled ram horns, thick braided beard, dark teal coat with copper clasps, warm grin'],
 'h9': [1, 'Alien humanoid: tall slender woman, deep green skin with leaf-like ridges, glowing yellow freckles, long moss colored hair, crimson flight jacket, calm look'],
 'h10': [1, 'Alien humanoid: wolf-like tracker, silver grey fur, pale blue eyes, one torn ear, long snout, black tactical harness over dark red scarf, alert look'],
 'a1': [1, 'Android: synthetic robot pilot with white porcelain face plates, thin seams glowing cyan, one cracked cheek panel revealing machinery, exposed mechanical neck, calm blank expression'],
 'a2': [1, 'Android: female synthetic pilot, polished golden metal face, sculpted metal hair, glowing white eyes, art deco lines, regal expression'],
 'a3': [1, 'Android: battered industrial robot head, chipped yellow paint, two round orange camera eyes, speaker grille mouth, thick cables, dented shoulders'],
 'a4': [1, 'Android: sleek black combat robot, glossy visor face with single horizontal red light strip, carbon fiber neck, angular shoulder armor'],
 'a5': [1, 'Android: old copper robot with green patina, rivets, glass dome head showing glowing gears and tubes, friendly blue eyes'],
 'a6': [1, 'Android: slim emerald green service robot, smooth oval faceplate with two vertical glowing eyes, brass trim, thin antenna on one side, dark formal collar, polite tilt of the head'],
 'a7': [1, 'Android: bulky old patrol robot, boxy riveted navy blue steel head shaped like a safe, one wide horizontal amber light strip for eyes, speaker grille instead of a mouth, two short side beacons, massive scratched blue and white shoulder plates, stern look'],
 'a8': [1, 'Android: female synthetic with matte black ceramic face, glowing magenta seams, short white fiber hair, one eye missing its cover showing optics, long grey coat, melancholic look'],
 'a9': [1, 'Android: patched scavenger robot built of mismatched red and grey parts, one big lens eye and one small, exposed wires, welded scars, curious look'],
 'a10': [1, 'Android: crystalline android, translucent light blue head with glowing circuits inside, silver neck rings, dark violet mantle, serene look'],
 'y1': [1, 'Cyborg: battle-scarred man, half of the face replaced with dark steel implants, glowing red mechanical eye, cables going into shaved skull, armored collar, clenched jaw'],
 'y2': [1, 'Cyborg: punk hacker woman, pink mohawk, chrome plates on temple and jaw, glowing cyan eye implant, neck ports with wires, smirk'],
 'y3': [1, 'Cyborg: elderly dark-skinned engineer man, grey beard, brass mechanical eye with lenses, metal cranial plate, breathing tube at the neck, thoughtful look'],
 'y4': [1, 'Cyborg: athletic soldier woman, black undercut hair, steel lower jaw replacement, blue glowing lines on skin, dark green armor, intense look'],
 'y5': [1, 'Cyborg: gaunt pale navigator man, both eyes replaced by a glowing green visor bolted to the skull, wires from temples, high black collar'],
 'y6': [1, 'Cyborg: beautiful feminine woman with long platinum blonde hair on one side, other side of the head dark steel plating, glowing violet mechanical eye, delicate silver seams on the cheek, red lipstick, black armored collar, cool determined look'],
 'y7': [1, 'Cyborg: broad-shouldered Black mercenary man, short dreadlocks, one side of the skull covered with brushed titanium, glowing orange mechanical eye, metal throat, dark red armored vest, confident look'],
 'y8': [1, 'Cyborg: young East Asian courier woman, short asymmetric blue hair, transparent visor implant over one eye, white ceramic cheek and ear implants, yellow and black jacket, playful smile'],
 'y9': [1, 'Cyborg: old admiral woman, short white hair, steel plate across the forehead, glowing green eye with scope lens, burn scars, dark navy coat with metal collar, strict look'],
 'y10': [1, 'Cyborg: hooded monk-like man, tattooed olive skin, lower face replaced by a bronze respirator, three small glowing blue lenses instead of one eye, brown robe with cables, calm look'],
 'm1': [1, 'Mutant: deformed radiation mutant pilot, bumpy greenish skin, uneven eyes of different size, asymmetric swollen jaw with crooked teeth, tattered orange spacesuit, sly grin'],
 'm2': [1, 'Mutant: hulking brute with grey stony cracked skin, tiny eyes, huge lower jaw with tusks, rusty shoulder plates, grumpy look'],
 'm3': [1, 'Mutant: woman with translucent pale skin, glowing green veins, white eyes, patches of missing hair, ragged hooded cloak, haunting look'],
 'm4': [1, 'Mutant: three-eyed smuggler with purple blotchy skin, drooping face, tentacle-like whiskers, patched brown vest, cunning smile'],
 'm5': [1, 'Mutant: insect-like mutant man, chitin plates growing on forehead and cheeks, one compound eye, mandible scars at the mouth, dark blue flight suit, wary look'],
 'm6': [1, 'Mutant: fungus-grown pilot man, orange mushroom caps growing from skull and shoulder, pale blotched skin, one swollen eye, stained yellow hazard suit, weary smile'],
 'm7': [1, 'Mutant: fish-like mutant woman, slick teal grey skin, gills on the neck, bulging golden eyes, thin wet dark hair, spiky teeth, rusty red diving jacket, suspicious look'],
 'm8': [1, 'Mutant: giant with rocky lava skin, glowing orange cracks across the face, bald, small burning eyes, thick black leather collar with chains, furious look'],
 'm9': [1, 'Mutant: man with two noses and four uneven eyes, warty olive skin, wild white hair tufts, dirty lab coat with goggles around the neck, mad grin'],
 'm10': [1, 'Mutant: horned scavenger girl, pinkish scaly skin patches, asymmetric antlers of bone, one blind white eye, messy black hair, patched green cloak, defiant look'],
}
# inna fryzura i strój tej samej postaci (edit-image-pixen, 1 generacja); klucz: id portretu, kreska, litera
KEEP = '. Keep the same person, exactly the same face, eyes, expression, pose, lighting and cockpit background.'
V = {
 'c3-b': [1, 'Change only the hairstyle and the outfit: a high ponytail with the same teal hair color, and a black leather jacket with a wide fur collar instead of the orange flight suit'],
 'c11-b': [1, 'Change only the hairstyle and the outfit: long shoulder-length wavy dark brown hair instead of short hair, and a white and orange astronaut flight suit with a metal neck ring instead of the blue jacket'],
}
def call(path, body=None):
    r = urllib.request.Request(API+path, json.dumps(body).encode() if body else None, {'Authorization': 'Bearer x', 'Content-Type': 'application/json', 'User-Agent': 'storm-craft-art'})
    try:
        with urllib.request.urlopen(r, timeout=170) as f: return json.load(f)
    except urllib.error.HTTPError as e: raise SystemExit(f'{path}: {e.code} {e.read()[:300]}')
left = lambda: call('/balance')['subscription']['generations']
def make(k):
    out = f'{FOLDER}/{k}.png'
    if os.path.exists(out): return
    j = call('/create-image-pixen', dict(description=STYLE+P[k][1], image_size=dict(width=W, height=H), seed=P[k][0], detail='highly detailed'))
    open(out, 'wb').write(base64.b64decode(j['image']['base64'].split(',')[-1])); print(k, 'gotowe', flush=True)
def variant(k):
    out = f'{FOLDER}/{k}.png'
    if os.path.exists(out): return
    src = base64.b64encode(open(f"{FOLDER}/{k.split('-')[0]}.png", 'rb').read()).decode()
    j = call('/edit-image-pixen', dict(image=dict(type='base64', base64=src, format='png'), description=V[k][1]+KEEP, no_background=False, seed=V[k][0]))
    job = j.get('background_job_id') or j['data']['background_job_id']
    while (r := call('/background-jobs/'+job))['status'] not in ('completed', 'failed'): time.sleep(3)
    if r['status'] == 'failed': raise SystemExit(f'{k}: {r}')
    open(out, 'wb').write(base64.b64decode(find(r).split(',')[-1])); print(k, 'gotowe', flush=True)
def find(o):
    if isinstance(o, dict):
        if isinstance(o.get('base64'), str): return o['base64']
        o = list(o.values())
    return next((y for y in map(find, o) if y), None) if isinstance(o, list) else None
def sheet():
    from PIL import Image
    K = [k for k in [*P, *V] if os.path.exists(f'{FOLDER}/{k}.png')]; s = Image.new('RGB', (W*COLS, H*-(-len(K)//COLS)))
    for i, k in enumerate(K): s.paste(Image.open(f'{FOLDER}/{k}.png').convert('RGB'), (i%COLS*W, i//COLS*H))
    s.save('data/pilots.png')
    print(len(K), 'portretów', os.path.getsize('data/pilots.png')//1024, 'KB')
if __name__ == '__main__':
    os.makedirs(FOLDER, exist_ok=True); a = sys.argv[1] if len(sys.argv) > 1 else 'plan'
    if a == 'plan': print('do zrobienia', [k for k in [*P, *V] if not os.path.exists(f'{FOLDER}/{k}.png')], 'zostało generacji', left())
    if a == 'rob':
        for k in sys.argv[2:] or [*P, *V]: (variant if k in V else make)(k)
        print('zostało generacji', left())
    if a == 'arkusz': sheet()
