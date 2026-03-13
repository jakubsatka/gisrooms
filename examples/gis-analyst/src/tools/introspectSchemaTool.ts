import {AiSliceState} from '@sqlrooms/ai';
import {RoomShellSliceState} from '@sqlrooms/room-shell';
import {StoreApi} from 'zustand';
import {z} from 'zod';

type StoreState = AiSliceState & RoomShellSliceState;

export function createIntrospectSchemaTool(store: StoreApi<StoreState>) {
  return {
    name: 'introspect_schema',
    description:
      'Inspect all tables and columns currently loaded in the database. ' +
      'Call this first before writing any SQL query to understand what data is available.',
    parameters: z.object({}),
    execute: async (
      _params: Record<string, never>,
      options?: {abortSignal?: AbortSignal},
    ) => {
      const connector = await store.getState().db.getConnector();
      const result = await connector.query(
        `SELECT table_name, column_name, data_type
           FROM information_schema.columns
           WHERE table_schema = 'main'
           ORDER BY table_name, ordinal_position`,
        {signal: options?.abortSignal},
      ).result;

      if (!result || result.numRows === 0) {
        return {
          llmResult: {
            success: true,
            details: 'No tables found. Drop a file to load data.',
            tables: {} as Record<string, {column: string; type: string}[]>,
          },
        };
      }

      // Group columns by table
      const tables: Record<string, {column: string; type: string}[]> = {};
      for (let i = 0; i < result.numRows; i++) {
        const tableName = String(result.getChildAt(0)?.get(i) ?? '');
        const columnName = String(result.getChildAt(1)?.get(i) ?? '');
        const dataType = String(result.getChildAt(2)?.get(i) ?? '');
        if (!tables[tableName]) {
          tables[tableName] = [];
        }
        tables[tableName].push({column: columnName, type: dataType});
      }

      const summary = Object.entries(tables)
        .map(
          ([t, cols]) =>
            `${t}: ${cols.map((c) => `${c.column} (${c.type})`).join(', ')}`,
        )
        .join('\n');

      return {
        llmResult: {
          success: true,
          details: summary,
          tables,
        },
      };
    },
  };
}
