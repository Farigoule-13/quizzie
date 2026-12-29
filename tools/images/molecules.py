#!/usr/bin/env python3
"""Dessine les molécules des fiches avec RDKit (pip install rdkit). Appelé par construire.mjs.
Entrée : liste JSON de SMILES sur l'entrée standard. Sortie : { smiles: { svg, brute } }. Un « [H] » écrit dans le SMILES est dessiné."""
import json, re, sys
from rdkit.Chem import rdDepictor
from rdkit import Chem
from rdkit.Chem.rdMolDescriptors import CalcMolFormula
from rdkit.Chem.Draw import rdMolDraw2D
out = {}
for s in json.load(sys.stdin):
    p = Chem.SmilesParserParams(); p.removeHs = '[H]' not in s
    m = Chem.MolFromSmiles(s, p)
    if m is None: raise SystemExit(f'SMILES illisible : {s}')
    rdDepictor.SetPreferCoordGen(m.GetRingInfo().NumRings() > 1 and any(m.GetRingInfo().NumAtomRings(i) > 1 and a.GetDegree() < 4 and not a.GetIsAromatic() for i, a in enumerate(m.GetAtoms())))  # cages (camphre, quinine)
    rdDepictor.Compute2DCoords(m)
    d = rdMolDraw2D.MolDraw2DSVG(-1, -1); o = d.drawOptions()
    o.fixedBondLength = 38; o.bondLineWidth = 3; o.minFontSize = 20; o.padding = .06; o.clearBackground = False; o.addStereoAnnotation = False
    o.explicitMethyl = m.GetNumAtoms() < 3
    m = rdMolDraw2D.PrepareMolForDrawing(m, kekulize=True, addChiralHs=False, wedgeBonds=True); o.prepareMolsBeforeDrawing = False; d.DrawMolecule(m); d.FinishDrawing()
    t = d.GetDrawingText()
    t = re.sub(r"<\?xml.*?\?>|<!--.*?-->|\s*xmlns:(rdkit|xlink)='[^']*'|\s*xml:space='[^']*'|\s*class='[^']*'|\s*baseProfile='[^']*'|\s*version='[^']*'", '', t, flags=re.S)
    w, h = map(float, re.search(r"viewBox='0 0 ([\d.]+) ([\d.]+)'", t).groups())  # marge : RDKit rogne les lettres du bord
    t = re.sub(r"width='[^']*' height='[^']*' viewBox='[^']*'", f"width='{w + 40:.0f}' height='{h + 40:.0f}' viewBox='-20 -20 {w + 40:.0f} {h + 40:.0f}'", t, count=1)
    out[s] = {'svg': re.sub(r'\s*\n\s*', ' ', t).strip(), 'brute': CalcMolFormula(m)}
json.dump(out, sys.stdout)
