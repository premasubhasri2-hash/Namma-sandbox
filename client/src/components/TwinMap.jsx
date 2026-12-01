import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

maplibregl.setWorkerUrl(workerUrl)

// Free vector map style (OpenStreetMap data). It already carries the required
// attribution, which the map shows in its bottom-right corner.
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'

const EMPTY = { type: 'FeatureCollection', features: [] }

// Adds a "state" to each road so the map can colour it.
function coloredRoads(roadsGeoJSON, overlay) {
  const closed = new Set(overlay.closed)
  const slow = new Set(overlay.slow)
  const reroute = new Set(overlay.reroute)
  return {
    ...roadsGeoJSON,
    features: roadsGeoJSON.features.map((feature) => {
      const id = feature.properties.id
      const state = closed.has(id) ? 'closed' : reroute.has(id) ? 'reroute' : slow.has(id) ? 'slow' : 'open'
      return { ...feature, properties: { ...feature.properties, state } }
    }),
  }
}

function nodePoints(nodes) {
  return {
    type: 'FeatureCollection',
    features: nodes.map((node) => ({
      type: 'Feature',
      properties: { id: node.id, name: node.name },
      geometry: { type: 'Point', coordinates: [node.lng, node.lat] },
    })),
  }
}

function labelElement(text, background, color) {
  const element = document.createElement('div')
  element.textContent = text
  element.style.cssText = `background:${background};color:${color};font:600 13px 'Instrument Sans',sans-serif;padding:3px 8px;border-radius:999px;border:2px solid #fff;box-shadow:0 1px 3px rgba(16,28,38,.35);white-space:nowrap`
  return element
}

// Position along a polyline, given how far (0 to 1) along it we are.
function pointAlong(coords, lengths, total, fraction) {
  let distance = fraction * total
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] === 0 ? 0 : Math.min(distance / lengths[i], 1)
      const [ax, ay] = coords[i]
      const [bx, by] = coords[i + 1]
      const bearing = (Math.atan2((bx - ax) * Math.cos((ay * Math.PI) / 180), by - ay) * 180) / Math.PI
      return { lngLat: [ax + (bx - ax) * t, ay + (by - ay) * t], bearing }
    }
    distance -= lengths[i]
  }
  return { lngLat: coords[0], bearing: 0 }
}

function vanElement(color) {
  const element = document.createElement('div')
  element.style.cssText = `position:relative;width:15px;height:27px;border-radius:5px;background:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(16,28,38,.45)`
  const windshield = document.createElement('div')
  windshield.style.cssText = 'position:absolute;top:3px;left:2px;right:2px;height:7px;border-radius:2px;background:#fff;opacity:.88'
  element.appendChild(windshield)
  return element
}

const VAN_COLORS = ['#7A2E8E', '#1E8A52', '#E8A317']

export default function TwinMap({ twin, overlay, vanRoutes, className }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  // The newest props, readable from map callbacks without re-creating the map.
  const latest = useRef({ twin, overlay })
  latest.current = { twin, overlay }

  // Pushes the newest data into the map, once the map has loaded.
  function sync() {
    const map = mapRef.current
    const { twin: data, overlay: ov } = latest.current
    if (!map || !map.getSource('roads') || !data) return

    map.getSource('roads').setData(coloredRoads(data.roadsGeoJSON, ov))
    map.getSource('nodes').setData(nodePoints(data.network.nodes))

    markersRef.current.forEach((marker) => marker.remove())
    markersRef.current = []
    const nodeById = new Map(data.network.nodes.map((n) => [n.id, n]))
    const add = (nodeId, text, background, color) => {
      const node = nodeById.get(nodeId)
      const marker = new maplibregl.Marker({ element: labelElement(text, background, color), offset: [0, -22] })
        .setLngLat([node.lng, node.lat])
        .addTo(map)
      markersRef.current.push(marker)
    }
    add(data.depotNodeId, 'Depot', '#7A2E8E', '#fff')
    data.deliveries.forEach((d) => add(d.nodeId, d.deliveryId, '#fff', '#101C26'))
  }

  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: [77.631, 12.934],
      zoom: 14.4,
      attributionControl: { compact: true },
    })
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')

    map.on('load', () => {
      map.addSource('roads', { type: 'geojson', data: EMPTY })
      map.addSource('nodes', { type: 'geojson', data: EMPTY })

      const width = ['interpolate', ['linear'], ['zoom'], 12, 4, 16, 10]
      map.addLayer({
        id: 'roads-casing',
        type: 'line',
        source: 'roads',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 7, 16, 15] },
      })
      map.addLayer({
        id: 'roads-line',
        type: 'line',
        source: 'roads',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-width': width,
          'line-color': ['match', ['get', 'state'], 'closed', '#D93A2B', 'reroute', '#7A2E8E', 'slow', '#E8A317', '#8794A1'],
        },
      })
      map.addLayer({
        id: 'roads-closed-dash',
        type: 'line',
        source: 'roads',
        filter: ['==', ['get', 'state'], 'closed'],
        layout: { 'line-cap': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': 2.5, 'line-dasharray': [0.1, 3] },
      })
      map.addLayer({
        id: 'nodes',
        type: 'circle',
        source: 'nodes',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 3.5, 16, 7],
          'circle-color': '#ffffff',
          'circle-stroke-color': '#101C26',
          'circle-stroke-width': 2.5,
        },
      })
      sync()
    })

    return () => {
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
      map.remove()
      mapRef.current = null
    }
    // The map is created once. Data changes are pushed by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    sync()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [twin, overlay])

  // Frame the whole delivery network once, when it first arrives.
  const framed = useRef(false)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !twin || framed.current) return
    const bounds = new maplibregl.LngLatBounds()
    twin.network.nodes.forEach((n) => bounds.extend([n.lng, n.lat]))
    map.fitBounds(bounds, { padding: { top: 60, bottom: 60, left: 60, right: 60 }, maxZoom: 16, duration: 0 })
    framed.current = true
  }, [twin])

  // Vans drive along their routes, looping. Skipped when the person's device is
  // set to reduce motion.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !vanRoutes?.length) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    const vans = vanRoutes
      .map((route, index) => {
        const lengths = route.coords.slice(1).map((c, i) => Math.hypot(c[0] - route.coords[i][0], c[1] - route.coords[i][1]))
        const total = lengths.reduce((a, b) => a + b, 0)
        if (total === 0) return null
        const marker = new maplibregl.Marker({
          element: vanElement(VAN_COLORS[index % VAN_COLORS.length]),
          rotationAlignment: 'map',
          pitchAlignment: 'map',
        })
          .setLngLat(route.coords[0])
          .addTo(map)
        return { route, lengths, total, marker, offset: index * 0.4 }
      })
      .filter(Boolean)

    const started = performance.now()
    const SECONDS_PER_LOOP = 18
    let frame
    const tick = (now) => {
      for (const van of vans) {
        const fraction = (((now - started) / 1000 / SECONDS_PER_LOOP) + van.offset) % 1
        const { lngLat, bearing } = pointAlong(van.route.coords, van.lengths, van.total, fraction)
        van.marker.setLngLat(lngLat).setRotation(bearing)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      vans.forEach((van) => van.marker.remove())
    }
  }, [vanRoutes])

  return <div ref={containerRef} className={className} />
}