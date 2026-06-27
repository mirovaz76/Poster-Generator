import { getDb, parseDbUrl } from "./db";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const designStyles = [
  {
    name: "Anti-Design",
    description: "Estilo desconstrutivo que desafia as normas de design tradicional com layouts assimétricos e tipografia ousada.",
    basePrompt:
      "Create a poster in Anti-Design style: deconstructed layout, asymmetrical composition, bold typography, clashing colors, experimental use of negative space, raw and unpolished aesthetic, challenging conventional design rules.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) in the image, positioned {numberOfPeople === 1 ? 'centrally' : 'scattered'} across the composition, photographed in {numberOfPeople} different crops/angles.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "subtitle", label: "Subtítulo", placeholder: "Digite o subtítulo" },
      { name: "tagline", label: "Slogan", placeholder: "Digite o slogan" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#000000",
      secondary: "#FFFFFF",
      accent: "#FF0000",
    },
  },
  {
    name: "Frutiger Aero",
    description: "Estilo retro futurista dos anos 2000 com formas arredondadas, gradientes brilhantes e tipografia playful.",
    basePrompt:
      "Create a poster in Frutiger Aero style: rounded shapes, glossy gradients, bright colors, playful typography, bubbly forms, 2000s aesthetic, smooth curves, optimistic and friendly vibe.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) with bright, glossy effects, positioned in rounded frames, with soft shadows and glowing auras around them.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "subtitle", label: "Subtítulo", placeholder: "Digite o subtítulo" },
      { name: "callToAction", label: "Chamada para Ação", placeholder: "Digite a CTA" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#FF69B4",
      secondary: "#00CED1",
      accent: "#FFD700",
    },
  },
  {
    name: "Brutalism",
    description: "Estilo minimalista com formas geométricas pesadas, cores sólidas e tipografia bold sem ornamentação.",
    basePrompt:
      "Create a poster in Brutalism style: heavy geometric shapes, solid colors, bold typography, minimal ornamentation, stark contrast, raw materials aesthetic, monolithic forms, powerful and imposing presence.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) positioned within stark geometric frames, high contrast lighting, raw and unrefined presentation.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "message", label: "Mensagem", placeholder: "Digite a mensagem" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#1A1A1A",
      secondary: "#FFFFFF",
      accent: "#808080",
    },
  },
  {
    name: "Maximalism",
    description: "Estilo exuberante com padrões complexos, múltiplas texturas, cores vibrantes e composição densa.",
    basePrompt:
      "Create a poster in Maximalism style: complex patterns, multiple textures, vibrant colors, dense composition, ornate details, layered elements, eclectic mix of visual elements, bold and expressive.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) surrounded by intricate patterns and ornamental elements, richly textured background, layered visual composition.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "subtitle", label: "Subtítulo", placeholder: "Digite o subtítulo" },
      { name: "details", label: "Detalhes", placeholder: "Digite detalhes adicionais" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#E91E63",
      secondary: "#00BCD4",
      accent: "#FFC107",
    },
  },
  {
    name: "Memphis",
    description: "Estilo pós-moderno dos anos 80 com formas geométricas coloridas, padrões ousados e tipografia experimental.",
    basePrompt:
      "Create a poster in Memphis style: geometric shapes, bold colors, playful patterns, experimental typography, 80s aesthetic, postmodern design, vibrant and energetic, fun and unconventional.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) integrated with geometric Memphis shapes, surrounded by colorful abstract forms and patterns.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "subtitle", label: "Subtítulo", placeholder: "Digite o subtítulo" },
      { name: "accent", label: "Texto de Destaque", placeholder: "Digite o destaque" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#FF6B9D",
      secondary: "#C44569",
      accent: "#FFC75F",
    },
  },
  {
    name: "Spray Graffiti",
    description: "Estilo urbano com elementos de street art, traços soltos, cores vibrantes e composição dinâmica.",
    basePrompt:
      "Create a poster in Spray Graffiti style: street art elements, loose brushstrokes, vibrant colors, urban aesthetic, dynamic composition, spray paint effects, rebellious and energetic.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) integrated with graffiti elements, surrounded by spray paint effects and street art layers.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "tag", label: "Tag/Assinatura", placeholder: "Digite a tag" },
      { name: "message", label: "Mensagem", placeholder: "Digite a mensagem" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#FF1744",
      secondary: "#00E676",
      accent: "#FFEA00",
    },
  },
  {
    name: "Chromepunk",
    description: "Estilo futurista com efeitos metálicos, gradientes iridescentes, tipografia tech e composição digital.",
    basePrompt:
      "Create a poster in Chromepunk style: metallic effects, iridescent gradients, tech typography, digital aesthetic, chrome surfaces, cyberpunk influence, futuristic and sleek.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) with metallic and iridescent effects, integrated into a digital chromepunk environment.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "subtitle", label: "Subtítulo", placeholder: "Digite o subtítulo" },
      { name: "code", label: "Código/Comando", placeholder: "Digite o código" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#00D9FF",
      secondary: "#FF00FF",
      accent: "#00FF00",
    },
  },
  {
    name: "Zine Stack",
    description: "Estilo DIY com colagem, tipografia variada, texturas de papel e composição desconstruída.",
    basePrompt:
      "Create a poster in Zine Stack style: collage elements, varied typography, paper textures, DIY aesthetic, deconstructed composition, layered papers, handmade feel, experimental layout.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) as part of a collage composition, mixed with torn paper, varied textures, and layered elements.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "quote", label: "Citação", placeholder: "Digite uma citação" },
      { name: "credit", label: "Crédito", placeholder: "Digite o crédito" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#8B4513",
      secondary: "#D2691E",
      accent: "#FF6347",
    },
  },
  {
    name: "Y2K Girlhood",
    description: "Estilo nostálgico dos anos 2000 com cores pastel, tipografia bubbly, elementos femininos e composição playful.",
    basePrompt:
      "Create a poster in Y2K Girlhood style: pastel colors, bubbly typography, feminine elements, nostalgic 2000s aesthetic, playful composition, cute and whimsical, sparkles and glitter effects.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) in a Y2K aesthetic, surrounded by sparkles, hearts, stars, and cute decorative elements.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal", placeholder: "Digite o título" },
      { name: "vibe", label: "Vibe/Sentimento", placeholder: "Digite o sentimento" },
      { name: "emoji", label: "Emoji/Símbolo", placeholder: "Digite emoji ou símbolo" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#FFB6C1",
      secondary: "#FFE4E1",
      accent: "#DDA0DD",
    },
  },
  {
    name: "Showa Japanese",
    description: "Estilo inspirado no design japonês dos anos 1950-70 com caligrafía, padrões tradicionais e composição harmônica.",
    basePrompt:
      "Create a poster in Showa Japanese style: traditional Japanese calligraphy, vintage Japanese patterns, harmonious composition, 1950s-70s aesthetic, natural elements, minimalist elegance, cultural authenticity.",
    subjectAdapterTemplate:
      "Subject: {numberOfPeople} person(s) integrated with traditional Japanese elements, surrounded by calligraphy and natural motifs.",
    textFieldsConfig: [
      { name: "headline", label: "Título Principal (Kanji)", placeholder: "Digite em kanji ou romaji" },
      { name: "subtitle", label: "Subtítulo", placeholder: "Digite o subtítulo" },
      { name: "seal", label: "Selo/Carimbo", placeholder: "Digite o carimbo" },
    ],
    aspectRatioOptions: ["4:5", "1:1", "16:9"],
    colorPalette: {
      primary: "#2C2C2C",
      secondary: "#FFFFFF",
      accent: "#D4145A",
    },
  },
];

const aiModels = [
  { name: "DALL-E 3", provider: "openai" },
  { name: "Stable Diffusion 3", provider: "stability" },
  { name: "Gemini 1.5 Flash", provider: "google" }
];

export async function initializeDatabase() {
  if (!process.env.DATABASE_URL) {
    console.warn("[DB Init] DATABASE_URL não definida. Pulando inicialização automática do banco.");
    return;
  }

  console.log("[DB Init] Verificando e inicializando banco de dados de produção...");
  
  let connection: mysql.Connection | null = null;
  try {
    const config = parseDbUrl(process.env.DATABASE_URL);
    if (config) {
      // Se o host for 127.0.0.1, força localhost para bater com os privilégios padrão da Hostinger
      if (config.host === "127.0.0.1") {
        config.host = "localhost";
      }
      console.log(`[DB Init] Conectando ao host: ${config.host}:${config.port}, banco: ${config.database}, usuário: ${config.user}`);
      console.log(`[DB Init] Depuração da Senha: tamanho=${config.password.length}, inicia com="${config.password.substring(0, 3)}..."`);
      connection = await mysql.createConnection(config);
    } else {
      console.log(`[DB Init] Conectando via fallback URI: ${process.env.DATABASE_URL.substring(0, 30)}...`);
      connection = await mysql.createConnection(process.env.DATABASE_URL);
    }
    console.log("[DB Init] Conexão MySQL direta estabelecida com sucesso!");
  } catch (connError: any) {
    console.error("[DB Init] Erro crítico ao conectar diretamente ao MySQL:");
    console.error("  - Code:", connError?.code);
    console.error("  - Message:", connError?.sqlMessage || connError?.message);
    console.error("  - SQL State:", connError?.sqlState);
    return;
  }

  try {
    // 1. Criar tabela users se não existir
    console.log("[DB Init] Criando tabela 'users' se não existir...");
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS \`users\` (
        \`id\` int AUTO_INCREMENT NOT NULL,
        \`openId\` varchar(64) NOT NULL,
        \`name\` text,
        \`email\` varchar(320),
        \`loginMethod\` varchar(64),
        \`role\` enum('user','admin') NOT NULL DEFAULT 'user',
        \`createdAt\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updatedAt\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`lastSignedIn\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT \`users_id\` PRIMARY KEY(\`id\`),
        CONSTRAINT \`users_openId_unique\` UNIQUE(\`openId\`)
      );
    `);

    // 2. Ler e aplicar o arquivo SQL de migração drizzle
    console.log("[DB Init] Aplicando migrações de esquemas de tabelas...");
    const sqlPath = path.resolve(__dirname, "../drizzle/0001_bizarre_ben_parker.sql");
    if (fs.existsSync(sqlPath)) {
      const sqlContent = fs.readFileSync(sqlPath, "utf8");
      const statements = sqlContent.split("--> statement-breakpoint");
      for (const statement of statements) {
        let sql = statement.trim();
        if (!sql) continue;
        // Injeta "IF NOT EXISTS" nos CREATE TABLE para evitar erros de execução repetida
        sql = sql.replace(/CREATE TABLE `/gi, "CREATE TABLE IF NOT EXISTS `");
        try {
          await connection.execute(sql);
        } catch (err: any) {
          if (!err.message.includes("already exists")) {
            console.warn(`[DB Init] Aviso ao executar comando SQL: ${err.message}`);
          }
        }
      }
    } else {
      console.warn("[DB Init] Arquivo de migração SQL não encontrado.");
    }

    // 3. Verificar se precisamos rodar o seed
    const [rows]: any = await connection.execute("SELECT COUNT(*) as count FROM design_styles");
    const count = rows && rows[0] ? rows[0].count : 0;

    if (count === 0) {
      console.log("[DB Init] Populando estilos de design (seed)...");
      for (const design of designStyles) {
        await connection.execute(`
          INSERT INTO design_styles 
          (name, description, basePrompt, subjectAdapterTemplate, textFieldsConfig, aspectRatioOptions, colorPalette) 
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          design.name,
          design.description,
          design.basePrompt,
          design.subjectAdapterTemplate,
          JSON.stringify(design.textFieldsConfig),
          JSON.stringify(design.aspectRatioOptions),
          JSON.stringify(design.colorPalette)
        ]);
        console.log(`[DB Init] ✓ Estilo semeado: ${design.name}`);
      }

      console.log("[DB Init] Populando modelos de IA (seed)...");
      for (const model of aiModels) {
        await connection.execute(`
          INSERT INTO ai_models (name, provider, isActive) VALUES (?, ?, ?)
        `, [model.name, model.provider, true]);
        console.log(`[DB Init] ✓ Modelo semeado: ${model.name}`);
      }
      console.log("[DB Init] Banco de dados populado com sucesso!");
    } else {
      console.log("[DB Init] Banco de dados já possui registros. Pulando seed.");
    }
  } catch (error: any) {
    console.error("[DB Init] Erro crítico ao inicializar banco de dados:");
    console.error("  - Code:", error?.code);
    console.error("  - Message:", error?.sqlMessage || error?.message);
    console.error("  - SQL State:", error?.sqlState);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}
