import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const root = process.cwd();
const port = Number(process.env.DED_CARTOONS_PORT ?? 4173);
const mimeTypes = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
};

createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const relativePath = pathname === '/' ? 'index.html' : pathname.slice(1);
  const filePath = resolve(root, relativePath);

  if (!filePath.startsWith(`${root}${sep}`) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  const isBrotliCompressed = extname(filePath) === '.br';
  const uncompressedPath = isBrotliCompressed ? filePath.slice(0, -3) : filePath;
  const headers = {
    'Content-Type': mimeTypes[extname(uncompressedPath)] ?? 'application/octet-stream',
  };
  if (isBrotliCompressed) {
    headers['Content-Encoding'] = 'br';
  }

  const size = statSync(filePath).size;
  const isVideo = extname(filePath) === '.mp4';
  if (isVideo) {
    headers['Accept-Ranges'] = 'bytes';
  }

  if (isVideo && request.headers.range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
    const start = match && match[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]));
    const end = match && match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) {
      response.writeHead(416, { 'Content-Range': `bytes */${size}` });
      response.end();
      return;
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    headers['Content-Length'] = end - start + 1;
    response.writeHead(206, headers);
    if (request.method === 'HEAD') {
      response.end();
    } else {
      createReadStream(filePath, { start, end }).pipe(response);
    }
    return;
  }

  headers['Content-Length'] = size;
  response.writeHead(200, headers);
  if (request.method === 'HEAD') {
    response.end();
  } else {
    createReadStream(filePath).pipe(response);
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Ded Cartoons disponible en http://localhost:${port}`);
});
