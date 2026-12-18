// Road coordinates stay in the driver's tangent frame. Physics uses arc distance.
export function curve(distance, z, x) {
  const phase = distance / 110,
    angle = phase - z / 110;
  const bank = 0.034 * Math.sin(angle);
  return {
    x:
      x +
      11 * (Math.sin(angle) - Math.sin(phase) + (z / 110) * Math.cos(phase)),
    y: x * bank,
    bank,
    yaw: 0.1 * (Math.cos(phase) - Math.cos(angle)),
  };
}
export function curveMaterial(material, phase) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.bendPhase = phase;
    shader.vertexShader =
      "uniform float bendPhase;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
 vec4 roadPosition=modelMatrix*vec4(transformed,1.);
 float zRoad=roadPosition.z/110.;
 float wave=sin(bendPhase-zRoad);
 roadPosition.y+=roadPosition.x*.034*wave;
 roadPosition.x+=11.*(wave-sin(bendPhase)+zRoad*cos(bendPhase));
 vec4 mvPosition=viewMatrix*roadPosition;
 gl_Position=projectionMatrix*mvPosition;`,
      );
  };
}
