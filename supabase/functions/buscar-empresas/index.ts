// Proxy para APIs públicas do OpenStreetMap (Nominatim + Overpass).
// Mantém a User-Agent adequada e evita chamadas diretas do navegador.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const USER_AGENT = "ProspectaPontoPro/1.0 (busca de empresas para prospecção comercial)";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org";
const OVERPASS_URL = "https://overpass-api.de/api/interpreter";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const acao = url.searchParams.get("acao") ?? "busca";

    if (acao === "busca") {
      return await buscar(req, url);
    }
    if (acao === "detalhes") {
      return await detalhes(url);
    }
    return json({ error: "Ação inválida." }, 400);
  } catch (err) {
    console.error("buscar-empresas erro:", err);
    return json({ error: "Falha ao consultar a fonte de dados. Tente novamente." }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function normalizar(texto: unknown): string {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

// Fluxo principal: geocodifica cidade/estado, busca empresas via Overpass.
async function buscar(req: Request, url: URL) {
  const { cidade, estado, segmento, nome } = await req.json().catch(() => ({}));

  if (!cidade && !estado && !nome && !segmento) {
    return json({ error: "Informe ao menos um filtro de pesquisa." }, 400);
  }

  // 1. Geocodificação (Nominatim) — apenas quando cidade/estado informados.
  let latitude: number | null = null;
  let longitude: number | null = null;
  let raioKm = 25;
  let localizacao = "";

  const partesLocal = [cidade, estado].filter(Boolean).join(", ");
  if (partesLocal) {
    const params = new URLSearchParams({
      format: "json",
      limit: "1",
      addressdetails: "0",
      country: "Brazil",
    });
    if (cidade) params.set("city", cidade);
    if (estado) params.set("state", estado);

    const geoRes = await fetch(`${NOMINATIM_URL}/search?${params.toString()}`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "pt-BR" },
    });
    if (!geoRes.ok) {
      console.error("nominatim status", geoRes.status, await geoRes.text().catch(() => ""));
      return json(
        { error: "Serviço de localização indisponível no momento.", debug_status: geoRes.status },
        502
      );
    }
    const geo = await geoRes.json();
    if (!Array.isArray(geo) || geo.length === 0) {
      return json({ resultados: [], total: 0, aviso: "Localização não encontrada. Verifique cidade e estado." });
    }
    latitude = Number(geo[0].lat);
    longitude = Number(geo[0].lon);
    localizacao = geo[0].display_name ?? partesLocal;
    // Cidades maiores merecem raio maior; ajuste simples por tipo de resultado.
    raioKm = geo[0].type === "administrative" || geo[0].type === "state" ? 40 : 20;
  }

  // 2. Monta a query Overpass com filtros de nome e/ou segmento.
  const filtrosTags: string[] = [];
  const nomeNorm = normalizar(nome);
  const segNorm = normalizar(segmento);

  if (segNorm) {
    filtrosTags.push(`["name"~"${escaparRegex(segNorm)}",i]["shop"~"${escaparRegex(segNorm)}",i]`);
    filtrosTags.push(`["name"~"${escaparRegex(segNorm)}",i]["office"~".+"]`);
    filtrosTags.push(`["name"~"${escaparRegex(segNorm)}",i]["craft"~".+"]`);
  }
  if (nomeNorm) {
    filtrosTags.push(`["name"~"${escaparRegex(nomeNorm)}",i]["shop"~".+"]`);
    filtrosTags.push(`["name"~"${escaparRegex(nomeNorm)}",i]["office"~".+"]`);
    filtrosTags.push(`["name"~"${escaparRegex(nomeNorm)}",i]["craft"~".+"]`);
    filtrosTags.push(`["name"~"${escaparRegex(nomeNorm)}",i]["company"~".+"]`);
  }
  if (filtrosTags.length === 0) {
    // Sem nome/segmento: busca comércios e escritórios ao redor.
    filtrosTags.push(`["shop"~".+"]`);
    filtrosTags.push(`["office"~".+"]`);
  }

  const limitar = latitude !== null && longitude !== null;
  const corpo = `[out:json][timeout:25];
${filtrosTags
  .map(
    (f) =>
      `(${limitar ? `node(around:${raioKm * 1000},${latitude},${longitude})${f};\nway(around:${raioKm * 1000},${latitude},${longitude})${f};` : `node(area:a)${f};\nway(area:a)${f};`})`
  )
  .join("\n")}
${limitar ? "" : `  (area.a = {geocodeArea: ${(estado ?? cidade) ? `"${escapar(estado || cidade)}"` : '""'}});`}
out center 120;`;

  // Quando sem localização, usa busca textual do Nominatim como fallback simples.
  const overpassRes = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": USER_AGENT,
    },
    body: `data=${encodeURIComponent(corpo)}`,
  });

  if (!overpassRes.ok) {
    return json({ error: "Serviço de busca de empresas sobrecarregado. Tente em instantes." }, 502);
  }

  const overpass = await overpassRes.json();
  const elementos = Array.isArray(overpass?.elements) ? overpass.elements : [];

  const resultados = elementos
    .map((el: Record<string, unknown>) => {
      const tags = (el.tags ?? {}) as Record<string, string>;
      const lat = el.lat ?? (el.center as { lat?: number })?.lat;
      const lon = el.lon ?? (el.center as { lon?: number })?.lon;
      return {
        id: `${el.type}/${el.id}`,
        nome: tags.name ?? "Sem nome registrado",
        categoria: tags.shop ?? tags.office ?? tags.craft ?? tags.company ?? tags.amenity ?? null,
        endereco: [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(", ") || null,
        bairro: tags["addr:suburb"] ?? null,
        cidade: tags["addr:city"] ?? null,
        estado: tags["addr:state"] ?? null,
        cep: tags["addr:postcode"] ?? null,
        telefone: tags.phone ?? tags["contact:phone"] ?? null,
        site: tags.website ?? tags["contact:website"] ?? null,
        latitude: lat ?? null,
        longitude: lon ?? null,
      };
    })
    .filter((e: { nome: string }) => e.nome !== "Sem nome registrado" || segNorm === "" );

  // Remove duplicados por nome+cidade.
  const vistos = new Set<string>();
  const unicos = resultados.filter((e: { nome: string; cidade: string | null }) => {
    const chave = `${normalizar(e.nome)}|${normalizar(e.cidade)}`;
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });

  return json({ resultados: unicos, total: unicos.length, localizacao });
}

// Detalhes completos de um elemento (usado ao abrir o modal de detalhes).
async function detalhes(url: URL) {
  const id = url.searchParams.get("id");
  if (!id || !/^(node|way|relation)\/\d+$/.test(id)) {
    return json({ error: "Identificador inválido." }, 400);
  }
  const [tipo, idNum] = id.split("/");
  const res = await fetch(`${NOMINATIM_URL}/lookup?osm_ids=${tipo.charAt(0).toUpperCase()}${idNum}&format=json&addressdetails=1`, {
    headers: { "User-Agent": USER_AGENT, "Accept-Language": "pt-BR" },
  });
  if (!res.ok) {
    return json({ error: "Serviço de detalhes indisponível." }, 502);
  }
  const data = await res.json();
  return json({ detalhes: Array.isArray(data) && data.length > 0 ? data[0] : null });
}

function escapar(texto: string): string {
  return String(texto).replace(/["\\]/g, "\\$&");
}

function escaparRegex(texto: string): string {
  return String(texto).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
}
