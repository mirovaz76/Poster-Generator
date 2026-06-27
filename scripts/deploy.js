import ftp from 'basic-ftp';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { FTP_HOST, FTP_USER, FTP_PASSWORD, FTP_REMOTE_PATH } = process.env;

// Função auxiliar para copiar pastas de forma recursiva
function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function deploy() {
  if (!FTP_HOST || !FTP_USER || !FTP_PASSWORD) {
    console.error('❌ Credenciais FTP não configuradas no arquivo .env!');
    console.error('   Configure as seguintes variáveis no seu .env local:');
    console.error('   - FTP_HOST');
    console.error('   - FTP_USER');
    console.error('   - FTP_PASSWORD');
    process.exit(1);
  }

  // 1. Validar e construir diretório temporário consolidado
  const tempDir = path.resolve(__dirname, '../.deploy_temp');
  const distDir = path.resolve(__dirname, '../dist');
  const packageJson = path.resolve(__dirname, '../package.json');

  if (!fs.existsSync(distDir)) {
    console.error('❌ Pasta "dist" não encontrada! Execute o build primeiro: npm run build');
    process.exit(1);
  }

  console.log('📦 Consolidando arquivos de deploy em pasta temporária...');
  
  // Limpa diretório temporário anterior, se houver
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
  
  // Cria nova pasta e copia os arquivos compilados (Vite + Server)
  copyDirSync(distDir, tempDir);
  
  // Copia a pasta drizzle de migrações para o diretório de deploy
  const drizzleDir = path.resolve(__dirname, '../drizzle');
  copyDirSync(drizzleDir, path.join(tempDir, 'drizzle'));
  
  // Copia o arquivo pnpm-workspace.yaml para o diretório de deploy se existir
  const workspaceYaml = path.resolve(__dirname, '../pnpm-workspace.yaml');
  if (fs.existsSync(workspaceYaml)) {
    fs.copyFileSync(workspaceYaml, path.join(tempDir, 'pnpm-workspace.yaml'));
  }
  
  // Copia o arquivo .npmrc para o diretório de deploy se existir
  const npmrcFile = path.resolve(__dirname, '../.npmrc');
  if (fs.existsSync(npmrcFile)) {
    fs.copyFileSync(npmrcFile, path.join(tempDir, '.npmrc'));
  }
  
  // Copia a pasta patches para o diretório de deploy se existir
  const patchesDir = path.resolve(__dirname, '../patches');
  if (fs.existsSync(patchesDir)) {
    copyDirSync(patchesDir, path.join(tempDir, 'patches'));
  }
  
  // Copia o package.json de PRODUÇÃO (sem devDependencies e sem build script)
  const packageJsonProd = path.resolve(__dirname, '../package.production.json');
  fs.copyFileSync(packageJsonProd, path.join(tempDir, 'package.json'));

  const remotePath = FTP_REMOTE_PATH || '/';

  console.log('🚀 Iniciando deploy full-stack para Hostinger...');
  console.log(`   Host: ${FTP_HOST}`);
  console.log(`   Usuário: ${FTP_USER}`);
  console.log(`   Pasta remota: ${remotePath}`);
  console.log('');

  const client = new ftp.Client();
  client.ftp.verbose = true; // Habilita logs detalhados do FTP para debug do usuário

  try {
    console.log('🔌 Conectando ao servidor FTP da Hostinger...');
    await client.access({
      host: FTP_HOST,
      user: FTP_USER,
      password: FTP_PASSWORD,
      secure: false
    });
    console.log('✅ Conectado com sucesso!');

    console.log(`📁 Navegando e criando diretório remoto ${remotePath}...`);
    await client.ensureDir(remotePath);

    console.log('📤 Enviando arquivos consolidados (Vite frontend, Express backend, package.json)...');
    await client.uploadFromDir(tempDir);

    console.log('');
    console.log('🎉 Deploy concluído com sucesso!');
    console.log(`   Seu aplicativo está pronto para ser iniciado no hPanel!`);

  } catch (err) {
    console.error('');
    console.error('❌ Erro durante o deploy por FTP:');
    console.error(`   ${err.message}`);
    
    if (err.message.includes('Login incorrect')) {
      console.error('');
      console.error('💡 Dica: Verifique o FTP_USER e a senha de FTP no painel da Hostinger.');
    }
    process.exit(1);
  } finally {
    // 3. Limpa diretório temporário
    console.log('🧹 Limpando arquivos temporários locais...');
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    client.close();
  }
}

deploy();
