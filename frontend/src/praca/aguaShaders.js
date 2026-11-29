// Programas de vídeo da água. Posições em coordenadas do mundo; a fonte fica no centro.

export const MAXIMO_DE_IMPACTOS = 24

const NO_MUNDO = /* glsl */ `
  varying vec3 vMundo;
  void main() {
    vec4 mundo = modelMatrix * vec4(position, 1.0);
    vMundo = mundo.xyz;
    gl_Position = projectionMatrix * viewMatrix * mundo;
  }
`

// Superfície: quase invisível vista de cima e espelhando o céu vista de lado
export const SUPERFICIE = {
  vertexShader: NO_MUNDO,
  fragmentShader: /* glsl */ `
    uniform sampler2D ceu;
    uniform float tempo;
    uniform vec3 sol;
    uniform vec2 impactos[${MAXIMO_DE_IMPACTOS}];
    uniform int quantos;
    varying vec3 vMundo;

    // Inclinação da água: ondas miúdas somadas aos anéis de cada impacto
    vec2 inclinacao(vec2 p) {
      vec2 soma = vec2(0.0);
      vec2 direcoes[4] = vec2[](vec2(0.92, 0.39), vec2(-0.45, 0.89), vec2(0.2, -0.98), vec2(-0.97, -0.24));
      for (int i = 0; i < 4; i++) {
        float numero = 9.0 + float(i) * 5.3;
        float fase = dot(p, direcoes[i]) * numero + tempo * (1.7 + float(i) * 0.45);
        soma += direcoes[i] * cos(fase) * 0.022;
      }
      for (int i = 0; i < ${MAXIMO_DE_IMPACTOS}; i++) {
        if (i >= quantos) break;
        vec2 d = p - impactos[i];
        float r = length(d);
        if (r > 0.42 || r < 0.001) continue;
        float anel = cos(r * 62.0 - tempo * 15.0 + float(i) * 2.1);
        soma += (d / r) * anel * exp(-r * 9.0) * 0.2;
      }
      return soma;
    }

    // Mesma projeção da cúpula do céu
    vec3 corDoCeu(vec3 d) {
      float u = atan(d.z, -d.x) / 6.2831853 * 2.0;
      float v = clamp((asin(clamp(d.y, -1.0, 1.0)) + 0.06) / 1.16, 0.0, 1.0);
      return texture2D(ceu, vec2(u, v)).rgb;
    }

    void main() {
      vec2 i = inclinacao(vMundo.xz);
      vec3 normal = normalize(vec3(-i.x, 1.0, -i.y));
      vec3 olhar = normalize(cameraPosition - vMundo);
      float cosseno = clamp(dot(normal, olhar), 0.0, 1.0);
      float fresnel = 0.02 + 0.98 * pow(1.0 - cosseno, 4.0);
      vec3 refletido = reflect(-olhar, normal);
      refletido.y = abs(refletido.y);
      float brilho = pow(max(dot(refletido, normalize(sol)), 0.0), 180.0);
      // Cristas dos anéis pegam luz, para as ondas aparecerem mesmo olhando de cima
      float crista = smoothstep(0.035, 0.17, length(i));
      // Do céu, a água aproveita a claridade e as nuvens; o tom fica sempre azul
      vec3 ceuRefletido = corDoCeu(refletido);
      float claridade = dot(ceuRefletido, vec3(0.2126, 0.7152, 0.0722));
      vec3 reflexo = mix(claridade * vec3(0.5, 0.94, 1.3), ceuRefletido, 0.06);
      // Tom azul suave, que ainda deixa ver o fundo
      float opacidade = clamp(0.4 + fresnel * 0.55 + crista * 0.14 + brilho, 0.0, 0.94);
      vec3 fundo = vec3(0.09, 0.34, 0.5);
      vec3 cor = mix(fundo, reflexo, clamp(fresnel * 1.7, 0.0, 0.85));
      cor += vec3(0.36, 0.46, 0.52) * crista + vec3(1.6, 1.4, 1.1) * brilho;
      gl_FragColor = vec4(cor, opacidade);
      #include <colorspace_fragment>
    }
  `,
}

// Filetes: transparentes no meio, claros nas bordas e se desfazendo perto da queda
export const FILETE = {
  vertexShader: /* glsl */ `
    attribute float percurso;
    attribute float semente;
    uniform float tempo;
    varying vec2 vUv;
    varying float vPercurso;
    varying float vSemente;
    varying vec3 vNormal2;
    varying vec3 vOlhar;
    void main() {
      vUv = uv;
      vPercurso = percurso;
      vSemente = semente;
      vec3 p = position;
      // O filete treme um pouco mais à medida que cai
      p += normal * sin(uv.x * 23.0 - tempo * 17.0 + semente * 40.0) * 0.004 * percurso;
      vec4 mundo = modelMatrix * vec4(p, 1.0);
      vNormal2 = normalize(mat3(modelMatrix) * normal);
      vOlhar = cameraPosition - mundo.xyz;
      gl_Position = projectionMatrix * viewMatrix * mundo;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float tempo;
    uniform vec3 sol;
    varying vec2 vUv;
    varying float vPercurso;
    varying float vSemente;
    varying vec3 vNormal2;
    varying vec3 vOlhar;

    float acaso(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float ruido(vec2 p) {
      vec2 c = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(acaso(c), acaso(c + vec2(1.0, 0.0)), f.x),
                 mix(acaso(c + vec2(0.0, 1.0)), acaso(c + vec2(1.0, 1.0)), f.x), f.y);
    }

    void main() {
      vec3 normal = normalize(vNormal2);
      vec3 olhar = normalize(vOlhar);
      float borda = pow(1.0 - abs(dot(normal, olhar)), 1.6);
      // Manchas alongadas que correm no sentido da queda
      float corrente = ruido(vec2(vUv.x * 15.0 - tempo * 19.0 + vSemente * 61.0, vUv.y * 5.0));
      float gomos = ruido(vec2(vUv.x * 24.0 - tempo * 27.0 + vSemente * 23.0, vUv.y * 3.0));
      float quebra = mix(1.0, smoothstep(0.28, 0.72, gomos), smoothstep(0.45, 1.0, vPercurso));
      float cintilar = smoothstep(0.66, 0.92, corrente);
      float reflexo = pow(max(dot(reflect(-olhar, normal), normalize(sol)), 0.0), 24.0);
      float opacidade = (0.13 + borda * 0.42 + cintilar * 0.42 + reflexo * 0.5) * quebra;
      vec3 cor = mix(vec3(0.38, 0.65, 0.8), vec3(0.9, 0.97, 1.0), clamp(borda + cintilar + reflexo, 0.0, 1.0));
      gl_FragColor = vec4(cor, clamp(opacidade, 0.0, 0.85));
      #include <colorspace_fragment>
    }
  `,
}

// Rede de luz que a água projeta no fundo
export const LUZ_NO_FUNDO = {
  vertexShader: NO_MUNDO,
  fragmentShader: /* glsl */ `
    uniform float tempo;
    varying vec3 vMundo;
    void main() {
      vec2 p = vMundo.xz * 7.0;
      for (int i = 1; i < 4; i++) {
        float n = float(i);
        p += vec2(sin(p.y * 0.9 + tempo * 0.7 * n), cos(p.x * 1.1 - tempo * 0.55 * n)) * 0.55 / n;
      }
      float rede = pow(1.0 - abs(sin(p.x) * sin(p.y)), 7.0);
      gl_FragColor = vec4(vec3(0.72, 0.92, 1.0) * rede * 0.2, 1.0);
      #include <colorspace_fragment>
    }
  `,
}
