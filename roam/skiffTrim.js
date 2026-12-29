// Shared Golden Skiff Hull Trim shader helper for sun/skiff.js and roam/airframe.js.
// Keeps the ivory fuselage and gunmetal frame intact while upgrading red, ochre,
// and brass livery accents to burnished champagne gold via a live uniform.
export const GOLD_TRIM_PALETTE = Object.freeze({
  burnished: 0xf2b93b,
  champagne: 0xffe28a,
  brass: 0xf5cc62
});

export function createGoldUniform(initial = false) {
  return {value: initial ? 1 : 0};
}

export function applyGoldTrim(material, {gold, uniform} = {}) {
  if (!material) return null;
  if (material.userData?.goldTrimApplied) {
    const existing = material.userData.goldTrimUniform;
    if (gold !== undefined) existing.value = gold ? 1 : 0;
    return {
      uniform: existing,
      setGold: material.setGold,
      isGold: () => existing.value > 0.5
    };
  }

  const uGoldTrim = uniform || createGoldUniform(!!gold);
  material.userData = material.userData || {};
  material.userData.goldTrimUniform = uGoldTrim;
  material.userData.goldTrimApplied = true;
  material.goldTrim = uGoldTrim;

  const setGold = on => {
    const next = !!on;
    uGoldTrim.value = next ? 1 : 0;
    return next;
  };
  material.setGold = setGold;

  const prevCompile = material.onBeforeCompile;
  const prevKey = typeof material.customProgramCacheKey === 'function'
    ? material.customProgramCacheKey()
    : '';
  material.customProgramCacheKey = () => prevKey + ':goldTrim';

  material.onBeforeCompile = function (shader, renderer) {
    if (typeof prevCompile === 'function') prevCompile.call(this, shader, renderer);
    shader.uniforms.uGoldTrim = uGoldTrim;
    if (!shader.fragmentShader.includes('uniform float uGoldTrim;')) {
      shader.fragmentShader = 'uniform float uGoldTrim;\n' + shader.fragmentShader;
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', [
        '#include <color_fragment>',
        'float goldTrimMask = 0.0;',
        '#ifdef USE_COLOR',
        'if (uGoldTrim > 0.001) {',
        '  goldTrimMask = uGoldTrim * smoothstep(0.30, 0.40, vColor.r - vColor.b) * (1.0 - smoothstep(0.16, 0.34, vColor.b));',
        '  vec3 goldTone = mix(',
        '    vec3(0.888, 0.485, 0.044),',
        '    mix(vec3(0.913, 0.604, 0.122), vec3(1.000, 0.761, 0.254), smoothstep(0.24, 0.34, vColor.g)),',
        '    smoothstep(0.10, 0.22, vColor.g)',
        '  );',
        '  diffuseColor.rgb = mix(diffuseColor.rgb, goldTone, goldTrimMask);',
        '}',
        '#endif'
      ].join('\n'))
      .replace('#include <metalnessmap_fragment>', [
        '#include <metalnessmap_fragment>',
        'if (goldTrimMask > 0.001) {',
        '  roughnessFactor = mix(roughnessFactor, max(0.22, roughnessFactor - 0.22), goldTrimMask);',
        '  metalnessFactor = mix(metalnessFactor, 0.62, goldTrimMask);',
        '}'
      ].join('\n'))
      .replace('#include <opaque_fragment>', [
        'if (goldTrimMask > 0.001) {',
        '  float goldRim = pow(max(0.0, 1.0 - abs(dot(normalize(vViewPosition), normal))), 2.8);',
        '  outgoingLight += vec3(1.0, 0.80, 0.36) * (0.045 + 0.18 * goldRim) * goldTrimMask;',
        '}',
        '#include <opaque_fragment>'
      ].join('\n'));
  };

  return {
    uniform: uGoldTrim,
    setGold,
    isGold: () => uGoldTrim.value > 0.5
  };
}
