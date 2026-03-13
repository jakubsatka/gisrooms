import {FileDropzone} from '@sqlrooms/dropzone';
import {RoomPanel} from '@sqlrooms/room-shell';
import {TableStructurePanel} from '@sqlrooms/sql-editor';
import {toast} from '@sqlrooms/ui';
import {RoomPanelTypes, useRoomStore} from '../store';

export const DataPanel = () => {
  const addFile = useRoomStore((state) => state.addFile);
  return (
    <RoomPanel type={RoomPanelTypes.enum['data']}>
      <FileDropzone
        className="h-50 p-5"
        acceptedFormats={{
          'text/csv': ['.csv'],
          'text/tsv': ['.tsv'],
          'text/parquet': ['.parquet'],
          'text/json': ['.json'],
          'text/geojson': ['.geojson'],
          'application/geo+json': ['.geojson'],
          'application/geopackage+sqlite3': ['.gpkg'],
        }}
        onDrop={async (files) => {
          for (const file of files) {
            try {
              const addedTable = await addFile(file);
              toast.success('Table created', {
                description: `${file.name} loaded as "${addedTable}"`,
              });
            } catch (error) {
              toast.error('Error loading file', {
                description: `${file.name}: ${error}`,
              });
            }
          }
        }}
      >
        <div className="text-muted-foreground text-xs">
          Drop GeoJSON, Parquet, CSV, or GeoPackage files.
          <br />
          Files stay local to your browser.
        </div>
      </FileDropzone>
      <TableStructurePanel />
    </RoomPanel>
  );
};
