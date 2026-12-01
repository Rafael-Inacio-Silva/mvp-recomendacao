// Ossos da Universal Animation Library (padrão Unreal) -> ossos humanoides do VRM
// As clavículas ficam de fora: a pose de repouso delas difere da do VRoid e joga os ombros para trás.
const LADOS = { l: 'left', r: 'right' }
const DEDOS = { thumb: 'Thumb', index: 'Index', middle: 'Middle', ring: 'Ring', pinky: 'Little' }
const FALANGES = {
  thumb: ['Metacarpal', 'Proximal', 'Distal'],
  outros: ['Proximal', 'Intermediate', 'Distal'],
}

function mapaDosLados() {
  const mapa = {}
  for (const [s, lado] of Object.entries(LADOS)) {
    Object.assign(mapa, {
      ['upperarm_' + s]: lado + 'UpperArm',
      ['lowerarm_' + s]: lado + 'LowerArm',
      ['hand_' + s]: lado + 'Hand',
      ['thigh_' + s]: lado + 'UpperLeg',
      ['calf_' + s]: lado + 'LowerLeg',
      ['foot_' + s]: lado + 'Foot',
      ['ball_' + s]: lado + 'Toes',
    })
    for (const [dedo, nome] of Object.entries(DEDOS)) {
      const falanges = dedo === 'thumb' ? FALANGES.thumb : FALANGES.outros
      falanges.forEach((falange, i) => {
        mapa[`${dedo}_0${i + 1}_${s}`] = lado + nome + falange
      })
    }
  }
  return mapa
}

export const MAPA_UAL = {
  pelvis: 'hips',
  spine_01: 'spine',
  spine_02: 'chest',
  spine_03: 'upperChest',
  neck_01: 'neck',
  Head: 'head',
  ...mapaDosLados(),
}
