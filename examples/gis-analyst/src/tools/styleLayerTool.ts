import {KeplerSliceState} from '@sqlrooms/kepler';
import {AiSliceState} from '@sqlrooms/ai';
import {StoreApi} from 'zustand';
import {z} from 'zod';
import {
  layerVisualChannelConfigChange,
  layerVisConfigChange,
} from '@kepler.gl/actions';

type StoreState = AiSliceState & KeplerSliceState;

export function createStyleLayerTool(store: StoreApi<StoreState>) {
  return {
    name: 'style_layer',
    description:
      'Change the visual encoding of a Kepler layer. ' +
      'Bind a column to the "color", "size", or "strokeColor" visual channel to encode data visually. ' +
      'Pass null for fieldName to clear the binding and revert to a flat color/size. ' +
      'Optionally set opacity (0–1) and strokeWidth. ' +
      'The dataset must already be on the map (use update_map first if needed).',
    parameters: z.object({
      datasetId: z
        .string()
        .describe(
          'The DuckDB table name / Kepler dataset ID whose layer to restyle',
        ),
      channel: z
        .enum(['color', 'size', 'strokeColor'])
        .describe(
          'Visual channel to bind the field to: "color" for fill color, "size" for point radius/line width, "strokeColor" for outline color',
        ),
      fieldName: z
        .string()
        .nullable()
        .describe(
          'Column name to encode by (e.g. "voltage", "material"). Pass null to clear the channel binding.',
        ),
      visConfig: z
        .object({
          opacity: z
            .number()
            .min(0)
            .max(1)
            .optional()
            .describe('Layer opacity between 0 (transparent) and 1 (opaque)'),
          strokeWidth: z.number().optional().describe('Stroke width in pixels'),
        })
        .optional()
        .describe(
          'Optional rendering overrides applied after the channel binding',
        ),
    }),
    execute: async ({
      datasetId,
      channel,
      fieldName,
      visConfig,
    }: {
      datasetId: string;
      channel: 'color' | 'size' | 'strokeColor';
      fieldName: string | null;
      visConfig?: {opacity?: number; strokeWidth?: number};
    }) => {
      const state = store.getState();
      const mapId = state.kepler.config.currentMapId;

      if (!mapId) {
        return {
          llmResult: {success: false, errorMessage: 'No active map found.'},
        };
      }

      const visState = state.kepler.map[mapId]?.visState;

      // Find the first layer whose dataId matches the dataset
      const layer = visState?.layers?.find(
        (l: any) => l.config.dataId === datasetId,
      );
      if (!layer) {
        return {
          llmResult: {
            success: false,
            errorMessage: `No layer found for dataset "${datasetId}". Use update_map to add it to the map first.`,
          },
        };
      }

      // Resolve the full field object from the dataset (Kepler needs the Field type, not just the name)
      const dataset = visState?.datasets?.[datasetId];
      const field = fieldName
        ? (dataset?.fields?.find((f: any) => f.name === fieldName) ?? null)
        : null;

      if (fieldName && !field) {
        return {
          llmResult: {
            success: false,
            errorMessage: `Column "${fieldName}" not found in dataset "${datasetId}".`,
          },
        };
      }

      try {
        // Map channel name to the LayerBaseConfig key
        const configKey =
          channel === 'color'
            ? 'colorField'
            : channel === 'size'
              ? 'sizeField'
              : 'strokeColorField';

        state.kepler.dispatchAction(
          mapId,
          layerVisualChannelConfigChange(layer, {[configKey]: field}, channel),
        );

        if (visConfig && Object.keys(visConfig).length > 0) {
          state.kepler.dispatchAction(
            mapId,
            layerVisConfigChange(layer, visConfig),
          );
        }

        return {
          llmResult: {
            success: true,
            details: fieldName
              ? `Layer for "${datasetId}" now encodes "${fieldName}" on the ${channel} channel.`
              : `${channel} channel cleared for layer "${datasetId}".`,
          },
        };
      } catch (error) {
        return {
          llmResult: {
            success: false,
            errorMessage: `Failed to restyle layer: ${error}`,
          },
        };
      }
    },
  };
}
