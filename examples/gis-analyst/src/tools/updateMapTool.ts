import {KeplerSliceState} from '@sqlrooms/kepler';
import {AiSliceState} from '@sqlrooms/ai';
import {StoreApi} from 'zustand';
import {z} from 'zod';

type StoreState = AiSliceState & KeplerSliceState;

export function createUpdateMapTool(store: StoreApi<StoreState>) {
  return {
    name: 'update_map',
    description:
      'Add a DuckDB table to the map as a new layer. ' +
      'Use this to visualize query results or loaded datasets on the Kepler.gl map. ' +
      'The table must already exist in the database.',
    parameters: z.object({
      tableName: z
        .string()
        .describe('The DuckDB table name to add to the map as a layer'),
      centerMap: z
        .boolean()
        .optional()
        .describe(
          'Whether to center the map on the new data. Defaults to true.',
        ),
    }),
    execute: async ({
      tableName,
      centerMap = true,
    }: {
      tableName: string;
      centerMap?: boolean;
    }) => {
      const state = store.getState();
      const mapId = state.kepler.config.currentMapId;

      if (!mapId) {
        return {
          llmResult: {
            success: false,
            errorMessage: 'No active map found.',
          },
        };
      }

      try {
        await state.kepler.addTableToMap(mapId, tableName, {
          autoCreateLayers: true,
          centerMap,
        });
        return {
          llmResult: {
            success: true,
            details: `Table "${tableName}" added to map as a new layer.`,
          },
        };
      } catch (error) {
        return {
          llmResult: {
            success: false,
            errorMessage: `Failed to add "${tableName}" to map: ${error}`,
          },
        };
      }
    },
  };
}
