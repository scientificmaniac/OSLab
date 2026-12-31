import { writeFileSync } from 'node:fs'
import { z } from 'zod'
import { packSchema } from '../src/course/import'
const schema = z.toJSONSchema(packSchema, { target: 'draft-2020-12' })
writeFileSync('public/oslab-bank.schema.json', JSON.stringify(schema, null, 2) + '\n')
