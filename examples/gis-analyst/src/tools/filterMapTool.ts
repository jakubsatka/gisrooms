import {KeplerSliceState} from '@sqlrooms/kepler';
import {AiSliceState} from '@sqlrooms/ai';
import {StoreApi} from 'zustand';
import {z} from 'zod';
import {addFilter, setFilter, removeFilter} from '@kepler.gl/actions';

type StoreState = AiSliceState & KeplerSliceState;

export function createFilterMapTool(store: StoreApi<StoreState>) {
  return {
    name: 'filter_map',
    description:
      'Apply a column filter to a Kepler dataset already on the map. ' +
      'Use "range" for numeric columns with [min, max] value, ' +
      '"select" for a single category value, ' +
      '"multiSelect" for multiple category values. ' +
      'Set clearExisting to true to replace all prior filters on the same dataset. ' +
      'The dataset must already be loaded (use update_map first if needed).',
    parameters: z.object({
      datasetId: z
        .string()
        .describe('The DuckDB table name / Kepler dataset ID to filter'),
      fieldName: z.string().describe('The column name to filter on'),
      filterType: z
        .enum(['range', 'select', 'multiSelect'])
        .describe(
          'Filter type: "range" for numeric [min, max], "select" for single value, "multiSelect" for array of values',
        ),
      value: z
        .union([
          z.tuple([z.number(), z.number()]),
          z.string(),
          z.array(z.string()),
        ])
        .describe(
          'Filter value: [min, max] for range; a string for select; string[] for multiSelect',
        ),
      clearExisting: z
        .boolean()
        .optional()
        .describe(
          'Remove all existing filters on this dataset before adding the new one. Defaults to false.',
        ),
    }),
    execute: async ({
      datasetId,
      fieldName,
      value,
      clearExisting = false,
    }: {
      datasetId: string;
      fieldName: string;
      filterType: 'range' | 'select' | 'multiSelect';
      value: [number, number] | string | string[];
      clearExisting?: boolean;
    }) => {
      const state = store.getState();
      const mapId = state.kepler.config.currentMapId;

      if (!mapId) {
        return {
          llmResult: {success: false, errorMessage: 'No active map found.'},
        };
      }

      try {
        // Optionally clear existing filters for this dataset (iterate in reverse to avoid index shifting)
        if (clearExisting) {
          const filters = state.kepler.map[mapId]?.visState?.filters ?? [];
          for (let i = filters.length - 1; i >= 0; i--) {
            if (filters[i].dataId?.includes(datasetId)) {
              state.kepler.dispatchAction(mapId, removeFilter(i));
            }
          }
        }

        // Capture the index the new filter will occupy
        const newIdx = (
          store.getState().kepler.map[mapId]?.visState?.filters ?? []
        ).length;

        state.kepler.dispatchAction(mapId, addFilter(datasetId));
        // 'name' expects a string array in Kepler internals
        state.kepler.dispatchAction(
          mapId,
          setFilter(newIdx, 'name', [fieldName]),
        );
        state.kepler.dispatchAction(mapId, setFilter(newIdx, 'value', value));

        return {
          llmResult: {
            success: true,
            details: `Filter on "${fieldName}" applied to dataset "${datasetId}".`,
          },
        };
      } catch (error) {
        return {
          llmResult: {
            success: false,
            errorMessage: `Failed to apply filter: ${error}`,
          },
        };
      }
    },
  };
}
