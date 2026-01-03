import { MAPS } from './MapData.js';

const CUSTOM_MAPS_PATH = '/maps';

export class MapLoader {
  static customMaps = {};
  static loaded = false;

  static async loadCustomMaps() {
    if (this.loaded) return this.customMaps;
    
    try {
      const indexResponse = await fetch(`${CUSTOM_MAPS_PATH}/index.json`);
      if (!indexResponse.ok) {
        console.log('No custom maps index found');
        this.loaded = true;
        return this.customMaps;
      }
      
      const mapList = await indexResponse.json();
      
      for (const mapFile of mapList) {
        try {
          const mapResponse = await fetch(`${CUSTOM_MAPS_PATH}/${mapFile}`);
          if (mapResponse.ok) {
            const mapData = await mapResponse.json();
            if (mapData.id && mapData.map) {
              this.customMaps[mapData.id] = {
                ...mapData.map,
                _custom: true,
                _meta: {
                  id: mapData.id,
                  version: mapData.version || '1.0',
                  author: mapData.author || 'Unknown',
                  description: mapData.description || '',
                  gameplay: mapData.gameplay || {}
                }
              };
              console.log(`Loaded custom map: ${mapData.name}`);
            }
          }
        } catch (e) {
          console.warn(`Failed to load map ${mapFile}:`, e);
        }
      }
    } catch (e) {
      console.log('Custom maps loading skipped:', e.message);
    }
    
    this.loaded = true;
    return this.customMaps;
  }

  static getAllMaps() {
    return { ...MAPS, ...this.customMaps };
  }

  static getMap(mapId) {
    return this.customMaps[mapId] || MAPS[mapId] || null;
  }

  static isCustomMap(mapId) {
    return !!this.customMaps[mapId];
  }

  static getMapGameplay(mapId) {
    const customMap = this.customMaps[mapId];
    if (customMap && customMap._meta && customMap._meta.gameplay) {
      return customMap._meta.gameplay;
    }
    return null;
  }
}

