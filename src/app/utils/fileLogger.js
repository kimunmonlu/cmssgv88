const fs = require('fs');
const path = require('path');

console.log('=== FILE LOGGER INIT ===');
console.log('Current directory:', __dirname);

// Tạo thư mục logs nếu chưa có
const logDir = path.join(__dirname, '../../storage/app/logs');
console.log('Log directory:', logDir);
console.log('Log directory exists:', fs.existsSync(logDir));

if (!fs.existsSync(logDir)) {
    console.log('Creating log directory...');
    fs.mkdirSync(logDir, { recursive: true });
    console.log('Log directory created');
} else {
    console.log('Log directory already exists');
}

// Tạo file log với timestamp
const logFile = path.join(logDir, 'request', 'logsErrors.log');
console.log('Log file:', logFile);

// Override console.log để ghi vào file
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;
const originalConsoleInfo = console.info;

function writeToFile(level, ...args) {
    const timestamp = new Date().toISOString();
    const message = args.map(arg => 
        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
    ).join(' ');
    
    const logEntry = `[${timestamp}] [${level}] ${message}\n`;
    
    fs.appendFileSync(logFile, logEntry, 'utf8');
    
    // Vẫn hiển thị trên console
    if (level === 'ERROR') {
        originalConsoleError(...args);
    } else if (level === 'WARN') {
        originalConsoleWarn(...args);
    } else if (level === 'INFO') {
        originalConsoleInfo(...args);
    } else {
        originalConsoleLog(...args);
    }
}

// Override các method console
console.log = (...args) => writeToFile('LOG', ...args);
console.error = (...args) => writeToFile('ERROR', ...args);
console.warn = (...args) => writeToFile('WARN', ...args);
console.info = (...args) => writeToFile('INFO', ...args);

console.log(`Logging initialized. All logs will be written to: ${logFile}`);

module.exports = {
    logFile,
    writeToFile
};
