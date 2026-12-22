import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import os from 'node:os';

const root = process.cwd();
const outDir = path.join(root, 'src', 'data');
const tmpDir = path.join(os.tmpdir(), `carrybee-xlsx-${Date.now()}`);
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

function decodeXml(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function excelSerialToDateStr(serial) {
  const num = Number(serial);
  if (Number.isNaN(num)) return serial;
  const ms = Math.round((num - 25569) * 86400 * 1000);
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

function colToIndex(col) {
  let idx = 0;
  for (let i = 0; i < col.length; i++) {
    idx = idx * 26 + (col.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function readXlsx(filename, dateCols = []) {
  const src = path.join(root, filename);
  const zipCopy = path.join(tmpDir, `${filename}.zip`);
  const dest = path.join(tmpDir, filename.replace('.xlsx', ''));
  fs.copyFileSync(src, zipCopy);
  execSync(
    `powershell -NoProfile -Command "$ProgressPreference = 'SilentlyContinue'; Expand-Archive -Path '${zipCopy}' -DestinationPath '${dest}' -Force"`
  );

  const ssPath = path.join(dest, 'xl', 'sharedStrings.xml');
  const sharedStrings = [];
  if (fs.existsSync(ssPath)) {
    const ssXml = fs.readFileSync(ssPath, 'utf8');
    const siMatches = ssXml.match(/<si>[\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const tMatches = [...si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)];
      sharedStrings.push(decodeXml(tMatches.map((m) => m[1]).join('')));
    }
  }

  const sheetXml = fs.readFileSync(path.join(dest, 'xl', 'worksheets', 'sheet1.xml'), 'utf8');
  const rowMatches = sheetXml.match(/<row[^>]*>[\s\S]*?<\/row>/g) || [];
  const rows = [];
  for (const r of rowMatches) {
    const rowArr = [];
    const cellRegex = /<c\s+([^>]*)>([\s\S]*?)<\/c>/g;
    let m;
    while ((m = cellRegex.exec(r)) !== null) {
      const attrs = m[1];
      const body = m[2];
      const refMatch = attrs.match(/r="([A-Z]+)\d+"/);
      const tMatch = attrs.match(/t="([^"]+)"/);
      const colIdx = refMatch ? colToIndex(refMatch[1]) : rowArr.length;
      const type = tMatch ? tMatch[1] : '';
      let val = '';
      if (type === 's') {
        const vMatch = body.match(/<v>([\s\S]*?)<\/v>/);
        val = vMatch ? sharedStrings[Number(vMatch[1])] : '';
      } else if (type === 'inlineStr') {
        const tMatches = [...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)];
        val = decodeXml(tMatches.map((x) => x[1]).join(''));
      } else {
        const vMatch = body.match(/<v>([\s\S]*?)<\/v>/);
        val = vMatch ? decodeXml(vMatch[1]) : '';
      }
      rowArr[colIdx] = val;
    }
    rows.push(rowArr);
  }

  const headers = rows[0];
  const objects = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((v) => v === undefined || v === '')) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      let v = row[idx] !== undefined ? row[idx] : '';
      if (dateCols.includes(h) && v !== '' && !Number.isNaN(Number(v)) && Number(v) > 30000) {
        v = excelSerialToDateStr(v);
      }
      obj[h] = v;
    });
    objects.push(obj);
  }
  return objects;
}

const rawCustomers = readXlsx('customers.xlsx');
const rawDeliveryMen = readXlsx('delivery_men.xlsx', ['joining_date']);
const rawOrders = readXlsx('orders.xlsx', ['order_pickup_date', 'order_delivery_date']);
const rawOrderLogs = readXlsx('order_logs.xlsx', ['log_creation_time', 'log_update_time']);

const customers = rawCustomers.map((c) => {
  const parts = c.address.split(',').map((s) => s.trim());
  return {
    id: Number(c.id),
    name: c.name,
    address: c.address,
    area: parts[0] || '',
    zone: parts[1] || '',
    registered_city: parts[2] || '',
  };
});

const deliveryMen = rawDeliveryMen.map((d) => ({
  id: Number(d.id),
  name: d.name,
  working_area: d.working_area,
  joining_date: d.joining_date,
}));

const orders = rawOrders.map((o) => ({
  order_id: Number(o.order_id),
  order_status: o.order_status,
  customer_id: Number(o.customer_id),
  delivery_man_id: Number(o.delivery_man_id),
  pickup_city: o.pickup_city,
  delivery_city: o.delivery_city,
  order_pickup_date: o.order_pickup_date,
  order_delivery_date: o.order_delivery_date,
}));

const orderLogs = rawOrderLogs.map((l) => ({
  id: Number(l.id),
  order_id: Number(l.order_id),
  current_status: l.current_status,
  description: l.description,
  city: l.city,
  log_creation_time: l.log_creation_time,
  log_update_time: l.log_update_time,
}));

fs.writeFileSync(path.join(outDir, 'customers.json'), JSON.stringify(customers));
fs.writeFileSync(path.join(outDir, 'delivery_men.json'), JSON.stringify(deliveryMen));
fs.writeFileSync(path.join(outDir, 'orders.json'), JSON.stringify(orders));
fs.writeFileSync(path.join(outDir, 'order_logs.json'), JSON.stringify(orderLogs));

fs.rmSync(tmpDir, { recursive: true, force: true });

console.log(
  `Generated JSON datasets in src/data: ${customers.length} customers, ${deliveryMen.length} delivery men, ${orders.length} orders, ${orderLogs.length} order logs.`
);

