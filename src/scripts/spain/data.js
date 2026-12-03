const files = {
  balances: "datos/saldos-69767.json",
  population: "datos/poblacion-68065.json",
  populationByBirth: "datos/poblacion-edad-nacimiento-68536.json",
  internalBirth: "datos/interior-nacimiento.json",
  internalNationality: "datos/interior-nacionalidad.json",
  provinceAge: "datos/provincias-edad-nacimiento-69765.json",
  provinceNat: "datos/provincias-edad-nacionalidad-69764.json",
  capitalExt: "datos/capitales-exterior-nacimiento-nacionalidad.json",
  capitalIntAge: "datos/capitales-interior-edad.json",
  capitalExtAge: "datos/capitales-exterior-edad.json",
  ages: "datos/grupos-edad-quinquenales.json",
  capitalAges: "datos/grupos-edad-exterior-capitales.json",
  boundaries: "cartografia/metadatos.json",
  p: "cartografia/provincias.json",
  r: "cartografia/ccaa.json",
  c: "cartografia/comarcas.json",
  cp: "cartografia/comarcas-por-provincia.json",
  m: "cartografia/municipios.json",
};

const indicatorFiles = {
  official: [],
  flows: ["internalBirth"],
  nat: ["internalNationality"],
  population: ["populationByBirth"],
  provinceAge: ["provinceAge", "ages"],
  provinceNat: ["provinceNat", "ages"],
  capitalExt: ["capitalExt"],
  capitalIntAge: ["capitalIntAge", "ages"],
  capitalExtAge: ["capitalExtAge", "capitalAges"],
};

export function createDataStore(base) {
  const values = {};
  async function load({ mode, level, province, unit }, progress) {
    const required = new Set([
      "balances",
      "population",
      "boundaries",
      level,
      ...indicatorFiles[mode],
    ]);
    if (level === "c" && province) required.add("cp");
    if (mode === "flows" && unit === "pctgroup")
      required.add("populationByBirth");
    const missing = [...required].filter((key) => !(key in values));
    if (!missing.length) return;
    let completed = 0;
    progress(completed, missing.length);
    await Promise.all(
      missing.map(async (key) => {
        const url = base + files[key];
        const response = await fetch(url);
        if (!response.ok)
          throw new Error(
            `Could not load ${files[key]} (HTTP ${response.status}).`,
          );
        values[key] = await response.json();
        progress(++completed, missing.length);
      }),
    );
  }
  return { values, load };
}
