import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

/**
 * Desktop-only post: a subtle bloom that only catches values above ~1.0
 * (suns, star cores, specular glints on the visor), then ACES Filmic tone
 * mapping for the whole frame. The composer renders in linear HDR, so the
 * renderer's own tone mapping is switched off while it's mounted.
 */
export default function Effects() {
  return (
    <EffectComposer multisampling={2} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        resolutionScale={0.5}
        intensity={0.42}
        luminanceThreshold={0.92}
        luminanceSmoothing={0.18}
        radius={0.55}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
