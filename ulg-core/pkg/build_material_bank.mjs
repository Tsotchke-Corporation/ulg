#!/usr/bin/env node
/**
 * @file build_material_bank.mjs
 * @brief Compiles ULG's canonical periodic-table (`elements.json`, 118 elements)
 *        and unified engineering/nuclear closure bank (`materialClosureBank.js`,
 *        27 materials) into the compact SHA-256 authenticated `materials.ulgmb01`
 *        binary artifact inside `@tsotchkecorp/ulg-core`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  ULGMB01_FLOATS_PER_RECORD,
  encodeUlgmb01,
  normalizeElementJsonRecord,
  normalizeEngineeringRow
} from './opfsMaterialBank.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../..');

export async function buildMaterialBankArtifact(outputPath = path.join(__dirname, 'materials.ulgmb01')) {
  const elementsJsonPath = path.join(REPO_ROOT, 'data/material-properties/elements.json');
  const elementsRawText = fs.readFileSync(elementsJsonPath, 'utf8');
  const elementsJson = JSON.parse(elementsRawText);
  const elementRecords = elementsJson.records.map(normalizeElementJsonRecord);

  const closureBankUrl = pathToFileURL(
    path.join(REPO_ROOT, 'src/runtime/unified/materialClosureBank.js')
  ).href;
  const closureMod = await import(closureBankUrl);
  const unifiedBank = closureMod.buildUnifiedMaterialClosureBank();
  const unifiedJsonBytes = Buffer.byteLength(JSON.stringify(unifiedBank.rows), 'utf8');

  const engineeringRecords = unifiedBank.rows.map((rec, i) => {
    const slice = unifiedBank.packed.subarray(
      i * ULGMB01_FLOATS_PER_RECORD,
      (i + 1) * ULGMB01_FLOATS_PER_RECORD
    );
    return normalizeEngineeringRow(rec, slice);
  });

  const allRecords = [...elementRecords, ...engineeringRecords];
  const encoded = await encodeUlgmb01(allRecords, { chunkRecords: 32 });
  fs.writeFileSync(outputPath, encoded.bytes);

  const sourceJsonBytes = Buffer.byteLength(elementsRawText, 'utf8') + unifiedJsonBytes;
  const compressionRatio = sourceJsonBytes / encoded.totalBytes;

  return {
    outputPath,
    elementCount: elementRecords.length,
    engineeringCount: engineeringRecords.length,
    recordCount: encoded.recordCount,
    sourceJsonBytes,
    binaryBytes: encoded.totalBytes,
    compressionRatio,
    sha256Hex: encoded.sha256Hex
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const info = await buildMaterialBankArtifact();
  console.log(
    `[ULGMB01] Built ${path.basename(info.outputPath)}: ${info.recordCount} records ` +
    `(${info.elementCount} elements + ${info.engineeringCount} engineering) | ` +
    `JSON=${info.sourceJsonBytes} B -> ULGMB01=${info.binaryBytes} B ` +
    `(${info.compressionRatio.toFixed(2)}x smaller) | sha256=${info.sha256Hex.slice(0, 16)}...`
  );
}
