// workers/backup.js - Worker de Backup Automático da Pizzaria Passira

const sql = require('mssql');
const AWS = require('aws-sdk');
const fs = require('fs').promises;
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

// Configurações
const config = {
  database: {
    server: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME || 'pizzaria_passira_db',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'PassiraDB2024!',
    options: {
      encrypt: true,
      trustServerCertificate: true,
      enableArithAbort: true
    }
  },
  s3: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-east-1',
    bucket: process.env.BACKUP_S3_BUCKET || 'pizzaria-passira-backups'
  },
  backup: {
    localPath: '/tmp/backups',
    retentionDays: 30,
    compression: true
  }
};

// Inicializar AWS S3
const s3 = new AWS.S3({
  accessKeyId: config.s3.accessKeyId,
  secretAccessKey: config.s3.secretAccessKey,
  region: config.s3.region
});

// Criar diretório de backup se não existir
async function ensureBackupDirectory() {
  try {
    await fs.mkdir(config.backup.localPath, { recursive: true });
    console.log('✅ Diretório de backup criado/verificado');
  } catch (error) {
    console.error('❌ Erro ao criar diretório:', error);
    throw error;
  }
}

// Fazer backup do banco de dados
async function backupDatabase() {
  console.log('🔄 Iniciando backup do banco de dados...');
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFileName = `pizzaria_passira_backup_${timestamp}.bak`;
  const backupFilePath = path.join(config.backup.localPath, backupFileName);
  
  let pool;
  
  try {
    // Conectar ao SQL Server
    pool = await sql.connect(config.database);
    console.log('✅ Conectado ao SQL Server');
    
    // Executar comando de backup
    const backupQuery = `
      BACKUP DATABASE [${config.database.database}]
      TO DISK = N'${backupFilePath}'
      WITH FORMAT, INIT,
      NAME = N'Pizzaria Passira Full Backup ${timestamp}',
      SKIP, NOREWIND, NOUNLOAD, COMPRESSION, STATS = 10
    `;
    
    await pool.request().query(backupQuery);
    console.log(`✅ Backup criado: ${backupFileName}`);
    
    // Verificar tamanho do arquivo
    const stats = await fs.stat(backupFilePath);
    const fileSizeInMB = stats.size / (1024 * 1024);
    console.log(`📊 Tamanho do backup: ${fileSizeInMB.toFixed(2)} MB`);
    
    return {
      fileName: backupFileName,
      filePath: backupFilePath,
      size: stats.size,
      timestamp: timestamp
    };
    
  } catch (error) {
    console.error('❌ Erro ao fazer backup:', error);
    throw error;
    
  } finally {
    if (pool) {
      await pool.close();
    }
  }
}

// Comprimir backup
async function compressBackup(backupInfo) {
  if (!config.backup.compression) {
    return backupInfo;
  }
  
  console.log('🗜️ Comprimindo backup...');
  
  const compressedFileName = `${backupInfo.fileName}.gz`;
  const compressedFilePath = `${backupInfo.filePath}.gz`;
  
  try {
    await execAsync(`gzip -9 ${backupInfo.filePath}`);
    
    const stats = await fs.stat(compressedFilePath);
    const compressionRatio = ((1 - stats.size / backupInfo.size) * 100).toFixed(2);
    
    console.log(`✅ Backup comprimido: ${compressionRatio}% de redução`);
    
    return {
      ...backupInfo,
      fileName: compressedFileName,
      filePath: compressedFilePath,
      originalSize: backupInfo.size,
      size: stats.size,
      compressed: true
    };
    
  } catch (error) {
    console.error('❌ Erro ao comprimir:', error);
    return backupInfo;
  }
}

// Upload para S3
async function uploadToS3(backupInfo) {
  console.log('☁️ Enviando backup para S3...');
  
  const fileContent = await fs.readFile(backupInfo.filePath);
  const s3Key = `database/${new Date().getFullYear()}/${backupInfo.fileName}`;
  
  const params = {
    Bucket: config.s3.bucket,
    Key: s3Key,
    Body: fileContent,
    ContentType: backupInfo.compressed ? 'application/gzip' : 'application/octet-stream',
    ServerSideEncryption: 'AES256',
    StorageClass: 'STANDARD_IA', // Infrequent Access para economia
    Metadata: {
      'original-size': String(backupInfo.originalSize || backupInfo.size),
      'compressed-size': String(backupInfo.size),
      'database': config.database.database,
      'timestamp': backupInfo.timestamp,
      'compressed': String(backupInfo.compressed || false)
    }
  };
  
  try {
    const result = await s3.upload(params).promise();
    console.log(`✅ Backup enviado para S3: ${result.Location}`);
    
    return {
      ...backupInfo,
      s3Location: result.Location,
      s3Key: s3Key,
      s3ETag: result.ETag
    };
    
  } catch (error) {
    console.error('❌ Erro ao enviar para S3:', error);
    throw error;
  }
}

// Limpar backups antigos localmente
async function cleanupLocalBackups() {
  console.log('🧹 Limpando backups locais antigos...');
  
  try {
    const files = await fs.readdir(config.backup.localPath);
    let deletedCount = 0;
    
    for (const file of files) {
      const filePath = path.join(config.backup.localPath, file);
      const stats = await fs.stat(filePath);
      
      const ageInDays = (Date.now() - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);
      
      if (ageInDays > 1) { // Manter apenas backups do dia
        await fs.unlink(filePath);
        deletedCount++;
      }
    }
    
    if (deletedCount > 0) {
      console.log(`✅ ${deletedCount} backups locais removidos`);
    }
    
  } catch (error) {
    console.error('❌ Erro ao limpar backups locais:', error);
  }
}

// Limpar backups antigos no S3
async function cleanupS3Backups() {
  console.log('🧹 Limpando backups antigos no S3...');
  
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - config.backup.retentionDays);
  
  try {
    // Listar objetos no bucket
    const listParams = {
      Bucket: config.s3.bucket,
      Prefix: 'database/'
    };
    
    const listedObjects = await s3.listObjectsV2(listParams).promise();
    
    if (!listedObjects.Contents || listedObjects.Contents.length === 0) {
      return;
    }
    
    const deleteParams = {
      Bucket: config.s3.bucket,
      Delete: { Objects: [] }
    };
    
    listedObjects.Contents.forEach(({ Key, LastModified }) => {
      if (LastModified < cutoffDate) {
        deleteParams.Delete.Objects.push({ Key });
      }
    });
    
    if (deleteParams.Delete.Objects.length > 0) {
      const deleted = await s3.deleteObjects(deleteParams).promise();
      console.log(`✅ ${deleted.Deleted.length} backups antigos removidos do S3`);
    }
    
  } catch (error) {
    console.error('❌ Erro ao limpar S3:', error);
  }
}

// Verificar integridade do backup
async function verifyBackup(backupInfo) {
  console.log('🔍 Verificando integridade do backup...');
  
  try {
    // Verificar se o arquivo existe no S3
    const headParams = {
      Bucket: config.s3.bucket,
      Key: backupInfo.s3Key
    };
    
    const metadata = await s3.headObject(headParams).promise();
    
    if (metadata.ETag === backupInfo.s3ETag) {
      console.log('✅ Integridade do backup verificada');
      return true;
    } else {
      console.error('❌ Falha na verificação de integridade');
      return false;
    }
    
  } catch (error) {
    console.error('❌ Erro ao verificar backup:', error);
    return false;
  }
}

// Enviar notificação de status
async function sendStatusNotification(status, details) {
  // TODO: Integrar com worker de notificações
  console.log(`📧 Notificação: ${status}`);
  console.log('Detalhes:', details);
}

// Executar backup completo
async function performFullBackup() {
  const startTime = Date.now();
  
  console.log('🍕 ====================================');
  console.log('   PIZZARIA PASSIRA - BACKUP AUTOMÁTICO');
  console.log('====================================');
  console.log(`📅 Data: ${new Date().toLocaleString('pt-BR')}`);
  console.log(`🗄️ Database: ${config.database.database}`);
  console.log(`☁️ S3 Bucket: ${config.s3.bucket}`);
  console.log('====================================\n');
  
  try {
    // 1. Preparar diretório
    await ensureBackupDirectory();
    
    // 2. Fazer backup do banco
    let backupInfo = await backupDatabase();
    
    // 3. Comprimir backup
    backupInfo = await compressBackup(backupInfo);
    
    // 4. Upload para S3
    backupInfo = await uploadToS3(backupInfo);
    
    // 5. Verificar integridade
    const isValid = await verifyBackup(backupInfo);
    
    if (!isValid) {
      throw new Error('Falha na verificação de integridade do backup');
    }
    
    // 6. Limpar backups antigos
    await cleanupLocalBackups();
    await cleanupS3Backups();
    
    // 7. Calcular estatísticas
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    const stats = {
      fileName: backupInfo.fileName,
      originalSize: `${(backupInfo.originalSize / (1024 * 1024)).toFixed(2)} MB`,
      compressedSize: `${(backupInfo.size / (1024 * 1024)).toFixed(2)} MB`,
      duration: `${duration} segundos`,
      s3Location: backupInfo.s3Location,
      timestamp: new Date().toISOString()
    };
    
    console.log('\n====================================');
    console.log('✅ BACKUP CONCLUÍDO COM SUCESSO!');
    console.log('====================================');
    console.log(`📁 Arquivo: ${stats.fileName}`);
    console.log(`💾 Tamanho original: ${stats.originalSize}`);
    console.log(`🗜️ Tamanho comprimido: ${stats.compressedSize}`);
    console.log(`⏱️ Duração: ${stats.duration}`);
    console.log(`☁️ S3: ${stats.s3Location}`);
    console.log('====================================\n');
    
    // Enviar notificação de sucesso
    await sendStatusNotification('SUCCESS', stats);
    
    return stats;
    
  } catch (error) {
    console.error('❌ ERRO NO BACKUP:', error);
    
    // Enviar notificação de erro
    await sendStatusNotification('ERROR', {
      error: error.message,
      timestamp: new Date().toISOString(),
      duration: `${((Date.now() - startTime) / 1000).toFixed(2)} segundos`
    });
    
    throw error;
  }
}

// Executar backup de logs
async function backupLogs() {
  console.log('📄 Fazendo backup dos logs...');
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const logsArchiveName = `logs_${timestamp}.tar.gz`;
  const logsArchivePath = path.join(config.backup.localPath, logsArchiveName);
  
  try {
    // Comprimir logs
    await execAsync(`tar -czf ${logsArchivePath} ./logs/`);
    
    // Upload para S3
    const fileContent = await fs.readFile(logsArchivePath);
    
    const params = {
      Bucket: config.s3.bucket,
      Key: `logs/${new Date().getFullYear()}/${logsArchiveName}`,
      Body: fileContent,
      ContentType: 'application/gzip',
      ServerSideEncryption: 'AES256'
    };
    
    const result = await s3.upload(params).promise();
    console.log(`✅ Logs arquivados: ${result.Location}`);
    
    // Limpar arquivo local
    await fs.unlink(logsArchivePath);
    
    return result.Location;
    
  } catch (error) {
    console.error('❌ Erro ao arquivar logs:', error);
  }
}

// Backup incremental (diferencial)
async function performIncrementalBackup() {
  console.log('🔄 Executando backup incremental...');
  
  // TODO: Implementar backup incremental
  // Isso requer tracking das mudanças desde o último backup completo
  
  console.log('ℹ️ Backup incremental não implementado, executando backup completo');
  return performFullBackup();
}

// Restaurar backup
async function restoreBackup(backupKey) {
  console.log(`🔄 Restaurando backup: ${backupKey}`);
  
  try {
    // 1. Download do S3
    const params = {
      Bucket: config.s3.bucket,
      Key: backupKey
    };
    
    const data = await s3.getObject(params).promise();
    const localPath = path.join(config.backup.localPath, path.basename(backupKey));
    
    await fs.writeFile(localPath, data.Body);
    console.log('✅ Backup baixado do S3');
    
    // 2. Descomprimir se necessário
    if (localPath.endsWith('.gz')) {
      await execAsync(`gunzip ${localPath}`);
      localPath = localPath.replace('.gz', '');
    }
    
    // 3. Restaurar no SQL Server
    const pool = await sql.connect(config.database);
    
    const restoreQuery = `
      RESTORE DATABASE [${config.database.database}]
      FROM DISK = N'${localPath}'
      WITH REPLACE, NOUNLOAD, STATS = 10
    `;
    
    await pool.request().query(restoreQuery);
    console.log('✅ Backup restaurado com sucesso');
    
    await pool.close();
    
    // 4. Limpar arquivo local
    await fs.unlink(localPath);
    
    return true;
    
  } catch (error) {
    console.error('❌ Erro ao restaurar backup:', error);
    throw error;
  }
}

// Listar backups disponíveis
async function listAvailableBackups() {
  try {
    const params = {
      Bucket: config.s3.bucket,
      Prefix: 'database/',
      MaxKeys: 100
    };
    
    const data = await s3.listObjectsV2(params).promise();
    
    const backups = data.Contents.map(item => ({
      key: item.Key,
      size: `${(item.Size / (1024 * 1024)).toFixed(2)} MB`,
      lastModified: item.LastModified,
      storageClass: item.StorageClass
    }));
    
    console.log(`📋 ${backups.length} backups disponíveis`);
    return backups;
    
  } catch (error) {
    console.error('❌ Erro ao listar backups:', error);
    throw error;
  }
}

// Scheduler principal
async function startBackupScheduler() {
  console.log('⏰ Scheduler de backup iniciado');
  
  // Se executado via PM2 com cron_restart, executar backup e sair
  if (process.env.PM2_CRON_RESTART) {
    console.log('🔄 Executando backup agendado via PM2');
    
    try {
      await performFullBackup();
      await backupLogs();
      process.exit(0);
    } catch (error) {
      console.error('❌ Erro no backup agendado:', error);
      process.exit(1);
    }
  }
  
  // Caso contrário, executar em loop com intervalo
  const interval = process.env.BACKUP_INTERVAL || 24 * 60 * 60 * 1000; // 24 horas
  
  while (true) {
    try {
      await performFullBackup();
      await backupLogs();
      
      console.log(`⏱️ Próximo backup em ${interval / 1000 / 60 / 60} horas`);
      await new Promise(resolve => setTimeout(resolve, interval));
      
    } catch (error) {
      console.error('❌ Erro no backup:', error);
      
      // Aguardar 1 hora antes de tentar novamente
      await new Promise(resolve => setTimeout(resolve, 60 * 60 * 1000));
    }
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('⚠️ SIGINT recebido, encerrando worker de backup...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('⚠️ SIGTERM recebido, encerrando worker de backup...');
  process.exit(0);
});

// Tratamento de erros
process.on('uncaughtException', (error) => {
  console.error('❌ Erro não capturado:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promise rejeitada:', reason);
  process.exit(1);
});

// Iniciar worker
if (require.main === module) {
  startBackupScheduler().catch(error => {
    console.error('❌ Erro fatal no worker de backup:', error);
    process.exit(1);
  });
}

// Exportar funções para uso externo
module.exports = {
  performFullBackup,
  performIncrementalBackup,
  restoreBackup,
  listAvailableBackups,
  backupLogs
};