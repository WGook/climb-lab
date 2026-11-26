"""Prepare offline TGU-only skin, hair and muscle data from MakeHuman CC0 assets.

Usage: CLIMB_MODEL_CACHE=/path/to/model python prepare_tgu.py /path/to/extracted/system-pack
Accepts a flat folder or the official asset-pack directory tree (see docs/media.md).
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

from rig import source_files

HERE = Path(__file__).resolve().parent
OUT = HERE / 'tgu-materials'


def obj(path, selected=None):
    coords, tex, faces, uvfaces, materials = [], [], [], [], []
    group = ''
    for line in path.read_text().splitlines():
        row = line.split()
        if not row:
            continue
        if row[0] == 'v':
            coords.append([float(v) * .1 for v in row[1:4]])
        elif row[0] == 'vt':
            tex.append([float(v) for v in row[1:3]])
        elif row[0] == 'g':
            group = row[1]
        elif row[0] == 'f' and (selected is None or group in selected):
            pairs = [[int(v) - 1 for v in pair.split('/')[:2]] for pair in row[1:]]
            for i in range(1, len(pairs)-1):
                tri = np.array([pairs[0],pairs[i],pairs[i+1]])
                faces.append(tri[:,0])
                uvfaces.append(tri[:,1])
                materials.append(group)
    return np.array(coords), np.array(tex), np.array(faces), np.array(uvfaces), materials


def verified(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Unexpected version of {path.name}')
    return path


def morph(path, dest, strength):
    for line in path.read_text().splitlines():
        row = line.split()
        if len(row) == 4 and row[0].isdigit():
            dest[int(row[0])] += np.asarray(row[1:], dtype=float)*strength*.1


def prepare(system):
    sources = json.loads((HERE/'tgu-materials/sources.json').read_text())
    def pack(name):
        path = next(system.rglob(name))
        return verified(path,sources['system'][name])

    base = source_files()
    xyz, uv, f, fu, groups = obj(base/'base.obj', {'body','helper-l-eye','helper-r-eye'})
    used = np.unique(f)
    shaped = xyz.copy()
    morph(base/'caucasian-male-young.target', shaped, .68)
    morph(base/'universal-male-young-maxmuscle-averageweight.target', shaped, .85)
    extra = np.zeros_like(xyz)
    # Keep the authored joint lengths. These remaining morphs affect the visible skin.
    for name, item in sources['muscles'].items():
        morph(verified(base/name,item['sha256']), extra, item['strength'])
    guides = (g != 'body' for g in groups)
    eyes = np.fromiter(guides, dtype='uint8')
    _, hair_uv, hair_faces, hair_uvfaces, _ = obj(pack('short02.obj'))
    scale = np.ones(3)
    mapped = []
    for line in pack('short02.mhclo').read_text().splitlines():
        row = line.split()
        if not row:
            continue
        if row[0] in ('x_scale','y_scale','z_scale'):
            axis = 'xyz'.index(row[0][0])
            scale[axis] = abs(shaped[int(row[1]),axis]-shaped[int(row[2]),axis])*10/float(row[3])
        elif len(row)==9 and row[0].isdigit():
            anchor = np.asarray(row[:3],dtype=int)
            mapped.append(np.asarray(row[3:6],dtype=float)@shaped[anchor] + np.asarray(row[6:],dtype=float)*.1*scale)
    assert len(mapped)==hair_faces.max()+1
    np.savez_compressed(OUT/'athlete.npz',delta=extra[used].astype('float32'),
        uv=uv.astype('float32'),uvfaces=fu.astype('int32'),eyes=eyes,
        hair=np.asarray(mapped,dtype='float32'),hairFaces=hair_faces.astype('int32'),
        hairUv=hair_uv.astype('float32'),hairUvFaces=hair_uvfaces.astype('int32'))
    raw = Image.open(pack('young_lightskinned_male_diffuse2.png')).convert('L')
    raw.resize((1536,1536),Image.Resampling.LANCZOS).save(OUT/'skin.webp',quality=91,method=6)
    raw = Image.open(pack('short02_diffuse.png')).convert('RGBA')
    raw.thumbnail((768,768),Image.Resampling.LANCZOS)
    raw.save(OUT/'hair.webp',quality=88,method=6)


if __name__=='__main__':
    args=argparse.ArgumentParser()
    args.add_argument('system_pack',type=Path)
    prepare(args.parse_args().system_pack)
