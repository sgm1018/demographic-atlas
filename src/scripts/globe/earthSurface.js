// Sample an equirectangular image through the same north-up orthographic
// projection as the statistical boundaries. One quad covers the viewport.
const vertexSource = `
  attribute vec2 position;
  varying vec2 screen;
  void main() {
    screen = vec2(position.x + 1.0, 1.0 - position.y) * 0.5;
    gl_Position = vec4(position, 0.0, 1.0);
  }`;

const fragmentSource = `
  precision highp float;
  varying vec2 screen;
  uniform vec2 dimensions, centre, origin;
  uniform float radius, detail, thematicVisible;
  uniform vec4 thematicExtent;
  uniform sampler2D world, iberia, thematic;
  const float pi = 3.14159265359;
  void main() {
    vec2 p = (screen * dimensions - centre) / radius;
    p.y = -p.y;
    float r2 = dot(p, p);
    if (r2 >= 1.0) discard;
    float front = sqrt(1.0 - r2);
    float c = cos(origin.y), s = sin(origin.y);
    float lat = asin(clamp(p.y * c + front * s, -1.0, 1.0));
    float lon = origin.x + atan(p.x, front * c - p.y * s);
    vec2 uv = vec2(fract(0.5 + lon / (2.0 * pi)), 0.5 - lat / pi);
    vec3 surface = texture2D(world, uv).rgb;
    vec2 degrees = vec2(uv.x * 360.0 - 180.0, 90.0 - uv.y * 180.0);
    vec2 local = (degrees - vec2(-22.0, 53.0)) / vec2(35.0, -29.0);
    if (detail > 0.0 && all(greaterThan(local, vec2(0.0))) && all(lessThan(local, vec2(1.0)))) {
      vec2 edge = min(local, 1.0 - local);
      float blend = smoothstep(0.0, 0.03, min(edge.x, edge.y)) * detail;
      surface = mix(surface, texture2D(iberia, local).rgb, blend);
    }
    float light = max(dot(vec3(p, front), normalize(vec3(-0.65, 0.46, 0.90))), 0.0);
    float rim = pow(1.0 - front, 3.8);
    vec3 lit = surface * (0.50 + 0.60 * light) + vec3(0.008, 0.026, 0.044);
    vec3 shaded = mix(lit, vec3(0.35, 0.68, 0.91), rim * 0.69);
    if (thematicVisible > 0.0) {
      vec2 uvData = (degrees - thematicExtent.xy) / thematicExtent.zw;
      if (all(greaterThanEqual(uvData, vec2(0.0))) && all(lessThanEqual(uvData, vec2(1.0)))) {
        vec4 data = texture2D(thematic, uvData);
        shaded = mix(shaded, data.rgb, data.a * 0.86);
      }
    }
    gl_FragColor = vec4(shaded, 1.0);
  }`;

function compile(gl, kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

export function createEarthSurface(baseUrl, onReady) {
  const layer = document.createElement('canvas');
  const gl = layer.getContext('webgl', {
    alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
  });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = compile(gl, kind, source);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(['dimensions', 'centre', 'origin', 'radius', 'detail', 'world', 'iberia', 'thematic', 'thematicExtent', 'thematicVisible']
    .map(name => [name, gl.getUniformLocation(program, name)]));
  gl.uniform1i(uniforms.world, 0);
  gl.uniform1i(uniforms.iberia, 1);
  gl.uniform1i(uniforms.thematic, 2);
  const textures = [gl.createTexture(), gl.createTexture(), gl.createTexture()];
  const ready = [false, false];
  let detailRequested = false;
  let disposed = false;
  textures.forEach((texture, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  });
  function loadTexture(unit, file) {
    const image = new Image();
    image.onload = () => {
      if (disposed || gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      ready[unit] = true;
      onReady();
    };
    image.src = baseUrl.replace(/\/?$/, '/') + 'globe/' + file;
  }
  loadTexture(0, 'blue-marble.webp');

  return {
    setThematic(raster) {
      if (disposed || gl.isContextLost()) return;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, textures[2]);
      if (raster) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, raster.canvas);
        gl.uniform4fv(uniforms.thematicExtent, raster.extent);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      }
    },
    draw(ctx, projection, radius, cx, cy, dpr = 1, useThematic = false) {
      if (!ready[0] || disposed || gl.isContextLost()) return false;
      const width = ctx.canvas.width / dpr, height = ctx.canvas.height / dpr;
      const scale = Math.min(dpr, 1.5);
      const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
      if (layer.width !== w || layer.height !== h) {
        layer.width = w;
        layer.height = h;
        gl.viewport(0, 0, w, h);
      }
      const [x, y] = projection.rotate();
      const magnification = radius / Math.min(width, height);
      if (!detailRequested && magnification > 1.3 && -x > -45 && -x < 37 && -y > 5 && -y < 72) {
        detailRequested = true;
        loadTexture(1, 'iberia.webp');
      }
      gl.uniform2f(uniforms.dimensions, width, height);
      gl.uniform2f(uniforms.centre, cx, cy);
      gl.uniform2f(uniforms.origin, -x * Math.PI / 180, -y * Math.PI / 180);
      gl.uniform1f(uniforms.radius, radius);
      gl.uniform1f(uniforms.thematicVisible, useThematic ? 1 : 0);
      gl.uniform1f(uniforms.detail, ready[1] ? Math.min(1, Math.max(0, magnification - 1)) : 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(layer, 0, 0, width, height);
      return true;
    },
    destroy() {
      disposed = true;
      textures.forEach(texture => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
