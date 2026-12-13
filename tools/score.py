"""Original trailer miniature for 橡果卫队. Synthesizes every voice in memory.

Run with Python 3 + NumPy. Tempo 120, 16 bars of 4/4 in D major / B minor.
"""
from pathlib import Path
import math
import wave
import numpy as np

RATE = 48000
N = RATE * 32
TAU = 2 * np.pi
rand = np.random.default_rng(1237)
dry = np.zeros((2, N))
room = np.zeros_like(dry)


def times(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def mix(beat, voice, gain, pan=0, send=.2, loose=.007):
    start = max(0, round((beat * .5 + rand.uniform(-loose, loose)) * RATE))
    length = min(N - start, len(voice))
    if length <= 0:
        return
    stereo = np.array([math.sqrt(1-pan), math.sqrt(1+pan)])[:, None]
    # Keep note ends smooth, even on the shortest drum transients.
    signal = voice[:length] * gain * rand.uniform(.957, 1.043)
    k = min(400, length)
    signal[-k:] *= np.linspace(1, 0, k)
    block = stereo * signal
    dry[:, start:start+length] += block
    room[:, start:start+length] += block * send


def smooth(noise, width):
    cum = np.cumsum(np.r_[np.zeros(width), noise])
    return (cum[width:] - cum[:-width]) / width


def breath(t, low=6, high=25):
    noise = rand.normal(size=len(t))
    return smooth(noise, low) - smooth(noise, high)


def env(t, length, att, decay):
    return (1 - np.exp(-t / att)) * np.exp(-np.maximum(0, t-length) / decay)


def pitch(key):
    return 440 * 2**((key-69)/12)


def pluck(beat, key, vol, pan, style='lute', sustain=1):
    # Mode-dependent damping and stretched partials, with a soft pick transient.
    settings = {
        'lute': ([1,.65,.18,.33,.115,.09,.054,.053,.064], .198, .000045, .26),
        'harp': ([1,.44,.28,.1,.13,.06,.032], .426, .000025, .36),
        'bass': ([1,.62,.28,.095,.06,.078,.06,.023], .313, .000018, .06),
        'bell': ([1,.295,.087,.15,.12,.058], .37, .000001, .46)
    }
    partials, ring, stiff, send = settings[style]
    ring *= sustain
    t = times(min(3, 6*ring))
    hz = pitch(key + rand.uniform(-.025,.025))
    phase = TAU * hz * (t - .00034*np.exp(-85*t))
    result = np.zeros_like(t)
    for h, strength in enumerate(partials,1):
        ratio = ([1,2.003,3.009,4.13,5.36,8.8][h-1] if style=='bell'
                 else h * math.sqrt(1+stiff*h*h))
        if ratio*hz > 12300:
            continue
        result += strength * np.sin(ratio*phase + .37*h) * np.exp(-t/ring*(1+.27*(h-1)))
    result += .19*breath(t,6,32)*np.exp(-t*85)
    attack = .006 if style=='bass' else .0013
    mix(beat, result*(1-np.exp(-t/attack)), vol, pan, send)


def solo(beat, key, beats, vol, pan, voice):
    dur = beats * .5
    # Separate the string desks and horn players in both pitch and position.
    harmonics, attack, tail, wobble, desks = {
        'flute': ([1,.205,.062,.035,.012,.009], .013,.052,.0037,1),
        'horn': ([1,.875,.54,.35,.21,.12,.064,.043], .027,.057,.0017,2),
        'string': ([1,.81,.51,.25,.24,.23,.15,.11,.09,.082,.063,.055], .057,.105,.0044,3),
        'bow': ([1,.77,.55,.43,.28,.27,.17,.13,.075,.082], .011,.033,.0019,1)
    }[voice]
    t = times(dur+tail*5)
    amp = env(t,dur,attack,tail)
    amp *= 1.18*np.exp(-t*6.8) if voice=='bow' else (.85+.15*np.cos(3*t))
    for desk in range(desks):
        spread = desk-(desks-1)*.5
        hz = pitch(key+spread*.072+rand.uniform(-.024,.024))
        vibrato = np.sin(TAU*t*rand.uniform(4.65,5.72)+rand.uniform(0,TAU))
        inst = 1 + vibrato*wobble*(1-np.exp(-t*6)) - .019*np.exp(-t*74)
        phase = np.cumsum(inst) * (TAU * hz / RATE)
        form = np.zeros_like(t)
        for h, strength in enumerate(harmonics,1):
            if hz*h>9100:
                break
            shade = 1/(1+(hz*h/4100)**2)
            if voice=='horn' and h>=3:
                shade = shade*(1-.94*np.exp(-25*t))
            form += np.sin(phase*h + rand.uniform(-1.4,1.4))*strength*shade
        if voice=='flute':
            form += breath(t)*(.11+.49*np.exp(-t*31))
        elif voice!='horn':
            form += .15*breath(t)
        mix(beat, form*amp, vol/np.sqrt(desks), pan+spread*.17, .34, .012)


def drum(beat, vol, pan=0, kind='low'):
    hz, weight, fall = {'low':(54,.163,118), 'high':(115,.108,93), 'side':(186,.069,73)}[kind]
    hz *= rand.uniform(.96,1.04)
    t = times(weight*6)
    phase = TAU*(hz*t + (fall/43)*(1-np.exp(-t*43)))
    body = np.sin(phase)*np.exp(-t/weight)
    for ratio, level in [(1.556,.30), (2.095,.40), (2.96,.125), (4.17,.10)]:
        body += level*np.sin(ratio*phase)*np.exp(-t/weight*ratio*.8)
    body += 1.15*breath(t,4,23)*np.exp(-t*78)
    if kind=='side':
        body += 1.85*breath(t,2,15)*np.exp(-t*19)
    mix(beat, body*(1-np.exp(-t*820)), vol, pan, .21, .003)


def shimmer(beat, vol, pan, decay=.09, reverse=False):
    t = times(decay*6)
    white = rand.normal(size=len(t))
    hiss = smooth(white,2)-smooth(white,7)
    # Clusters of metal modes punctuate the soft noise.
    for freq in (4540,6231,7522,9711,11075):
        hiss += .065*np.sin(TAU*freq*t) * np.exp(-t/decay)
    out = hiss*np.exp(-t/decay) * (1-np.exp(-t*520))
    if reverse:
        out=out[::-1]
        beat-=decay*12
    mix(beat, out, vol, pan, .23)


# Harmonic rhythm, two beats per voicing. The bass follows inversions into
# the relative minor and climbs back to the tonic for the closing fanfare.
chords = {
    'D': (38, [50,54,57,62]), 'D/F#':(42,[50,54,57,62]),
    'Bm':(35,[47,50,54,59]), 'G':(31,[47,50,55,59]),
    'A': (33,[45,49,52,57]), 'Asus':(33,[45,50,52,57]),
    'A/C#':(37,[45,49,52,57]), 'Em':(40,[47,52,55,59]),
    'F#': (30,[46,49,54,58])
}
bars = [
    ('D','D'), ('G','A'),
    ('D','D'), ('G','G'), ('Em','A'),
    ('D','D'), ('A/C#','A'), ('Bm','Bm'), ('G','Em'), ('Asus','A'),
    ('Bm','Bm'), ('G','G'), ('Em','Em'), ('Asus','A'),
    ('D','G'), ('D','D')
]
for bar, names in enumerate(bars):
    b=bar*4
    for half, name in enumerate(names):
        t=b+half*2
        bass, chord=chords[name]
        if bar==15 and half:
            continue
        if bar!=15:
            pluck(t,bass, .235 if bar>=5 else .181,0,'bass',1.02)
            pluck(t+1, bass+(7 if name in ('D','A','G','Em','Bm') else 12),.147,0,'bass',.6)
        else:
            pluck(t,bass,.24,0,'bass',1.65)
        if bar<5 or bar in (8,9,14,15):
            # A short rising arpeggio with the harp on the left and a plucked
            # answer on the right. Leave a little room for the lead.
            for step,index in enumerate([0,2,1,3]):
                pluck(t+step*(.21 if bar==15 else .5),chord[index]+12,
                      .063 if step%2 else .074, -.54,'harp',.84)
        if 2<=bar<10:
            for step in (.5,1.50):
                for k, note in enumerate(chord[1:]):
                    pluck(t+step+.014*k, note+12, .047, .49,'lute',.53)
        if 5<=bar<14:
            # Bowed ostinato. A second desk answers in contrary motion.
            for j,(key,vel) in enumerate(zip([0,2,1,2],[1,.70,.89,.72])):
                if bar==13 and half and j>=2:
                    break
                solo(t+.5*j,chord[key],.33,.087*vel,-.27,'bow')
                if j%2 or bar>=10:
                    solo(t+.5*j,chord[3-key]+12,.24,.054*vel,.45,'bow')
        if (bar<2 or bar>=5) and not (half and names[0]==names[1]):
            length=3.63 if names[0]==names[1] else 1.89
            if bar==15:
                length=2.32
            for j,key in enumerate(chord[1:]):
                solo(t,key+(12 if j==2 else 0),length,.035 if bar<2 else .049,[-.38,.22,-.18][j],'string')

# The whistle calls out the five-note opening figure. The harp answers the
# whistle during construction, the brass restates it in the battle sequence.
# Rows hold (onset in beats, MIDI pitch, duration in beats).
themes = [
    [(0,74,.65),(.75,78,.21),(1,81,.85),(2,83,.39),(2.5,81,.38),(3,78,.38),(3.5,74,.38)],
    [(0,79,.88),(1,71,.4),(1.5,74,.4),(2,76,1.25),(3.5,73,.3)],
    [(0,74,.4),(.5,69,.36),(1,66,.4),(1.5,69,.37),(2,74,.62),(2.75,76,.19),(3,78,.65)],
    [(0,79,.4),(.5,74,.36),(1,71,.4),(1.5,74,.35),(2,79,.61),(2.75,81,.18),(3,83,.73)],
    [(0,83,.44),(.5,81,.42),(1,79,.42),(1.5,76,.41),(2,73,.64),(2.75,74,.19),(3,76,.47),(3.5,81,.35)],
    [(0,74,.68),(.75,78,.19),(1,81,1.35),(2.5,78,.36),(3,76,.39),(3.5,74,.4)],
    [(0,73,.74),(.75,74,.2),(1,76,.89),(2,81,.42),(2.5,79,.43),(3,78,.41),(3.5,76,.41)],
    [(0,78,.68),(.75,81,.2),(1,83,1.19),(2.5,81,.38),(3,78,.42),(3.5,74,.37)],
    [(0,79,.89),(1,78,.47),(1.5,74,.39),(2,76,.9),(3,71,.48),(3.5,74,.41)],
    [(0,76,1.37),(1.5,74,.4),(2,73,.87),(3,69,.36),(3.5,73,.33)],
    [(0,71,.56),(.75,71,.19),(1,71,.42),(1.5,74,.39),(2,78,.86),(3,76,.38),(3.5,74,.4)],
    [(0,79,1.19),(1.5,78,.4),(2,74,.42),(2.5,71,.36),(3,67,.79)],
    [(0,71,.45),(.5,74,.36),(1,76,.41),(1.5,78,.38),(2,79,.87),(3,83,.85)],
    [(0,81,.65),(.75,79,.19),(1,76,.38),(1.5,74,.4),(2,73,.67),(2.75,74,.2),(3,76,.46)],
    [(0,74,.63),(.75,78,.19),(1,81,.82),(2,83,.76),(3,86,.39),(3.5,83,.35)],
    [(0,81,2.35)]
]
for bar,notes in enumerate(themes):
    for offset,key,length in notes:
        t=bar*4+offset
        amp=1.05 if offset%1==0 else .85
        if bar in (2,3,4):
            pluck(t,key,.115*amp,.045,'lute',1.13)
            if offset>=2 or bar==4:
                solo(t,key,length,.085*amp,-.13,'flute')
        if bar<=1 or 5<=bar<10 or bar>=12:
            solo(t,key,length,.113*amp,-.10,'flute')
        if bar>=5:
            solo(t,key-12,length,(.105 if bar>=10 else .075)*amp,.10,'horn')
            if bar in (10,11,14,15) and length>.55:
                solo(t,key-24,length,.082,.26,'horn')
        if bar in (0,1,2,3,5,7,14,15) and offset%1==0:
            pluck(t,key+12,.042*amp,.24,'bell',.9)

for b in [0,4,8,12,18,20,28,36,40,44,48,52,56,60]:
    end=b in (56,60)
    drum(b,.38 if end else .265)
    if b in (0,8,20,40,56,60):
        shimmer(b,.098,-.43,.30)
        shimmer(b+.018,.085,.49,.33)
for b in [8,20,40,56]:
    shimmer(b,.105,-.3,.235,True)
    shimmer(b,.10,.36,.248,True)

for bar in range(2,15):
    b=bar*4
    for beat in range(4):
        if bar==13 and beat==3:
            break
        if (beat==0 and bar in (6,8)) or beat==2:
            drum(b+beat,.26 if bar>=5 else .178)
        if beat%2:
            drum(b+beat,.136 if bar>=5 else .085,.14,'side')
            drum(b+beat+.038,.112,-.25,'high')
        shimmer(b+beat+.5,.049 if bar<10 else .06,-.4,.064)
        if bar>=5:
            shimmer(b+beat,.033,.4,.043)
    if bar in (4,6,7,9,10,12):
        drum(b+1.48,.122,-.34,'high')
        drum(b+3.52,.162,.38,'high')
    if 10<=bar<=12:
        for j in (0,1.5,2.75,3.25):
            drum(b+j,.185, -.35 if j<2 else .35,'high')

for t in (19,39,54):
    for k in range(4 if t!=54 else 6):
        drum(t+.25*k,.065+k*.021,(-1)**k*.31,'high' if k%3 else 'side')
for k,key in enumerate([69,74,78,81,86,90]):
    pluck(60+.17*k,key,.095-k*.007,-.43+.15*k,'bell',1.35)


def convolve(signal, impulse):
    size = 1 << (len(signal)+len(impulse)-2).bit_length()
    return np.fft.irfft(np.fft.rfft(signal,size)*np.fft.rfft(impulse,size),size)[:N]


# A common early-reflection field with two decorrelated tails.
t = times(1.64)
for ch in range(2):
    impulse = smooth(rand.normal(size=len(t)),11)*np.exp(-4.7*t)
    impulse *= np.clip((t-.021)*40,0,1)
    impulse *= .34 / np.sqrt(np.sum(impulse**2))
    for delay,level in zip([.013,.019,.027,.048,.061],[.33,-.23,.20,.13,-.11]):
        impulse[round((delay+rand.uniform(-.003,.003))*RATE)] += level
    dry[ch] += convolve(.62*room[ch]+.38*room[1-ch],impulse)

# Mild stereo-linked bus compression. Ease out under the end card.
energy = np.sqrt(np.mean(dry.reshape(2,-1,960)**2,axis=(0,2)))
gain = np.minimum(1,(.151/(energy+.00001))**.59)
ride = np.interp(np.arange(N),np.arange(len(gain))*960+480,gain)
dry *= smooth(ride,7200)
dry[:,:600] *= np.linspace(0,1,600)
dry[:,-RATE:] *= np.cos(np.linspace(0,np.pi*.5,RATE))**2
dry = .84*np.tanh(1.38*dry)
dry += rand.triangular(-1,0,1,size=dry.shape)/32768
pcm = np.round(dry.T*32767).astype('<i2')
path = Path(__file__).resolve().parents[1] / 'media' / 'score.wav'
path.parent.mkdir(exist_ok=True)
with wave.open(str(path),'wb') as audio:
    audio.setparams((2,2,RATE,N,'NONE','NONE'))
    audio.writeframes(pcm.tobytes())
print(path, 'seconds', N/RATE, 'peak', np.max(abs(dry)), 'rms', np.sqrt(np.mean(dry**2)))
