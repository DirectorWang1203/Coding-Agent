import Database from 'better-sqlite3';
// 如果 agent.db 不存在，会自动创建；如果存在，则直接连接
const db = new Database('agent.db');

// 强制开启外键约束
db.pragma('foreign_keys = ON');
// 开启 WAL 模式，大幅提升并发读写性能（Agent 频繁写入时必备）
db.pragma('journal_mode = WAL');

// 创建会话表
db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// 创建消息表
db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id INTEGER,
        role TEXT NOT NULL,  -- 'user' 或 'assistant'
        content TEXT NOT NULL,
        summarized BOOLEAN DEFAULT false,
        token_count INT DEFAULT 0, -- '总消耗Token数'
        input_tokens INT DEFAULT 0, -- '输入Token数'
        output_tokens INT DEFAULT 0, -- '输出Token数'
        cache_read_tokens INT DEFAULT 0, -- '命中缓存的Token数',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    )
`);

// 创建摘要表
db.exec(`
    CREATE TABLE IF NOT EXISTS summary (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id INTEGER,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    )
`);

console.log('SQLite 数据库初始化完成！');

export default db;