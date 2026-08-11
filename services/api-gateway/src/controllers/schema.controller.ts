import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';

export const parseSchema = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schemaPath = path.join(__dirname, '../../prisma/schema.prisma');
    const schemaContent = fs.readFileSync(schemaPath, 'utf-8');

    const models: any[] = [];
    const enums: any[] = [];

    // 1. Parse enums first to know which types are enums vs relations
    const enumNames = new Set<string>();
    const enumRegex = /enum\s+(\w+)\s+\{([^}]+)\}/g;
    let enumMatch;
    while ((enumMatch = enumRegex.exec(schemaContent)) !== null) {
      const enumName = enumMatch[1];
      const body = enumMatch[2];
      const values = body.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//'));
      enums.push({ name: enumName, values });
      enumNames.add(enumName);
    }

    // 2. Parse models
    const modelRegex = /model\s+(\w+)\s+\{([^}]+)\}/g;
    let modelMatch;
    while ((modelMatch = modelRegex.exec(schemaContent)) !== null) {
      const modelName = modelMatch[1];
      const body = modelMatch[2];

      const fields: any[] = [];
      const lines = body.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        // Ignore comments, block attributes, empty lines
        if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('@@')) continue;

        const parts = trimmed.split(/\s+/);
        if (parts.length >= 2) {
          const name = parts[0];
          const type = parts[1];
          const attributes = parts.slice(2).join(' ');

          const isList = type.includes('[]');
          const isOptional = type.includes('?');
          const cleanType = type.replace('[]', '').replace('?', '');

          const isEnum = enumNames.has(cleanType);
          
          let isRelation = false;
          let relationTo = null;

          const standardScalars = ['String', 'Int', 'Boolean', 'DateTime', 'Json', 'Float', 'Decimal', 'Bytes', 'BigInt'];
          
          if (!standardScalars.includes(cleanType) && !isEnum) {
            isRelation = true;
            relationTo = cleanType;
          }

          fields.push({
            name,
            type: cleanType,
            isList,
            isOptional,
            isEnum,
            isRelation,
            relationTo,
            attributes
          });
        }
      }

      models.push({ name: modelName, fields });
    }

    return res.status(200).json({ success: true, data: { models, enums } });
  } catch (error) {
    next(error);
  }
};
