import {
  AiSettingsSliceConfig,
  AiSettingsSliceState,
  AiSliceConfig,
  AiSliceState,
  createAiSettingsSlice,
  createAiSlice,
  createDefaultAiTools,
} from '@sqlrooms/ai';
import {createWasmDuckDbConnector} from '@sqlrooms/duckdb';
import {createKeplerSlice, KeplerSliceState} from '@sqlrooms/kepler';
import {
  createRoomShellSlice,
  createRoomStore,
  LayoutTypes,
  LoadFileOptions,
  MAIN_VIEW,
  RoomShellSliceState,
} from '@sqlrooms/room-shell';
import {createSqlEditorSlice, SqlEditorSliceState} from '@sqlrooms/sql-editor';
import {convertToValidColumnOrTableName} from '@sqlrooms/utils';
import {
  BotIcon,
  DatabaseIcon,
  Filter,
  Layers,
  Map as MapIcon,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import {z} from 'zod';
import {AiPanel} from './components/AiPanel';
import {DataPanel} from './components/DataPanel';
import {KeplerMapsContainer} from './components/KeplerMapsContainer';
import {
  KeplerSidePanelBaseMapManager,
  KeplerSidePanelFilterManager,
  KeplerSidePanelInteractionManager,
  KeplerSidePanelLayerManager,
} from './components/KeplerSidePanels';
import {SqlEditorPanel} from './components/SqlEditorPanel';
import {AI_SETTINGS} from './config';
import {createGisInstructions} from './instructions';
import {createFilterMapTool} from './tools/filterMapTool';
import {createIntrospectSchemaTool} from './tools/introspectSchemaTool';
import {createStyleLayerTool} from './tools/styleLayerTool';
import {createUpdateMapTool} from './tools/updateMapTool';

export const RoomPanelTypes = z.enum([
  'data',
  'layers',
  'filters',
  'interactions',
  'basemaps',
  'sql-editor',
  'ai-chat',
  MAIN_VIEW,
] as const);
export type RoomPanelTypes = z.infer<typeof RoomPanelTypes>;

export type RoomState = RoomShellSliceState &
  KeplerSliceState &
  SqlEditorSliceState &
  AiSliceState &
  AiSettingsSliceState & {
    addFile: (file: File, loadOptions?: LoadFileOptions) => Promise<string>;
  };

export const {roomStore, useRoomStore} = createRoomStore<RoomState>(
  (set, get, store) => {
    return {
      ...createRoomShellSlice({
        config: {
          dataSources: [],
        },
        connector: createWasmDuckDbConnector({
          initializationQuery: 'INSTALL spatial; LOAD spatial;',
          query: {
            castTimestampToDate: true,
            castBigIntToDouble: true,
          },
        }),
        layout: {
          config: {
            type: LayoutTypes.enum.mosaic,
            nodes: {
              direction: 'row',
              first: RoomPanelTypes.enum['data'],
              second: {
                direction: 'row',
                first: {
                  direction: 'column',
                  first: MAIN_VIEW,
                  second: RoomPanelTypes.enum['sql-editor'],
                  splitPercentage: 65,
                },
                second: RoomPanelTypes.enum['ai-chat'],
                splitPercentage: 60,
              },
              splitPercentage: 22,
            },
          },
          panels: {
            [RoomPanelTypes.enum['data']]: {
              title: 'Data',
              icon: DatabaseIcon,
              component: DataPanel,
              placement: 'sidebar',
            },
            [RoomPanelTypes.enum['layers']]: {
              title: 'Layers',
              icon: Layers,
              component: KeplerSidePanelLayerManager,
              placement: 'sidebar',
            },
            [RoomPanelTypes.enum['filters']]: {
              title: 'Filters',
              icon: Filter,
              component: KeplerSidePanelFilterManager,
              placement: 'sidebar',
            },
            [RoomPanelTypes.enum['interactions']]: {
              title: 'Interactions',
              icon: SlidersHorizontal,
              component: KeplerSidePanelInteractionManager,
              placement: 'sidebar',
            },
            [RoomPanelTypes.enum['basemaps']]: {
              title: 'Base Maps',
              icon: MapIcon,
              component: KeplerSidePanelBaseMapManager,
              placement: 'sidebar',
            },
            [RoomPanelTypes.enum['sql-editor']]: {
              title: 'SQL Editor',
              icon: Terminal,
              component: SqlEditorPanel,
              placement: 'main',
            },
            [RoomPanelTypes.enum['ai-chat']]: {
              title: 'GIS Assistant',
              icon: BotIcon,
              component: AiPanel,
              placement: 'main',
            },
            main: {
              title: 'Map',
              icon: () => null,
              component: KeplerMapsContainer,
              placement: 'main',
            },
          },
        },
      })(set, get, store),

      ...createKeplerSlice({actionLogging: false})(set, get, store),

      ...createSqlEditorSlice()(set, get, store),

      ...createAiSettingsSlice({config: AI_SETTINGS})(set, get, store),

      ...createAiSlice({
        config: AiSliceConfig.parse({
          sessions: [
            {
              id: 'default',
              name: 'GIS Analysis',
              modelProvider: 'openai',
              model: 'gpt-4.1',
              analysisResults: [],
              uiMessages: [],
              toolAdditionalData: {},
              messagesRevision: 0,
              prompt: '',
              isRunning: false,
              createdAt: new Date(),
              lastOpenedAt: Date.now(),
            },
          ],
          currentSessionId: 'default',
          openSessionTabs: ['default'],
        } satisfies AiSliceConfig),

        getInstructions: () => createGisInstructions(store),

        tools: {
          ...createDefaultAiTools(store, {query: {}}),
          introspect_schema: createIntrospectSchemaTool(store),
          update_map: createUpdateMapTool(store),
          filter_map: createFilterMapTool(store),
          style_layer: createStyleLayerTool(store),
        },
      })(set, get, store),

      addFile: async (file, loadOptions) => {
        const tableName = convertToValidColumnOrTableName(file.name);
        await get().db.connector.loadFile(file, tableName, loadOptions);
        await get().db.refreshTableSchemas();
        await get().kepler.syncKeplerDatasets();
        return tableName;
      },
    };
  },
);
