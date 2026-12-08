import * as THREE from "three";

export function disposeScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      if (object instanceof THREE.InstancedMesh) object.dispose();
      geometries.add(object.geometry);
      const surfaces = Array.isArray(object.material) ? object.material : [object.material];
      for (const surface of surfaces) materials.add(surface);
    }
    if (object instanceof THREE.Light && "shadow" in object) {
      (object as THREE.DirectionalLight).shadow.dispose();
    }
  });
  if (scene.environment) textures.add(scene.environment);
  materials.forEach((surface) => {
    if (surface instanceof THREE.ShaderMaterial) {
      for (const uniform of Object.values(surface.uniforms)) {
        if (uniform.value instanceof THREE.Texture) textures.add(uniform.value);
      }
    }
    for (const value of Object.values(surface)) {
      if (value instanceof THREE.Texture) textures.add(value);
    }
    surface.dispose();
  });
  textures.forEach((texture) => texture.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}
