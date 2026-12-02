import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

maplibregl.setWorkerUrl(workerUrl)

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'
const CENTER = [77.631, 12.934]

// A small map. Click to place the pin (or pass readOnly to only show it).
export default function LocationPicker({ value, onChange, readOnly = false, className }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: value ? [value.lng, value.lat] : CENTER,
      zoom: value ? 15 : 13,
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    if (!readOnly) {
      map.getCanvas().style.cursor = 'crosshair'
      map.on('click', (e) => onChangeRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }))
    }
    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // The map is created once. The pin is kept in sync by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!value) {
      markerRef.current?.remove()
      markerRef.current = null
      return
    }
    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({ color: '#D93A2B' }).setLngLat([value.lng, value.lat]).addTo(map)
    } else {
      markerRef.current.setLngLat([value.lng, value.lat])
    }
  }, [value])

  return <div ref={containerRef} className={className} />
}
