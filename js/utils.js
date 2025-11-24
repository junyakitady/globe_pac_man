import * as THREE from 'three';

export const EARTH_RADIUS = 5;

export function latLonToVector3(lat, lon, radius, offset = 0) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);

    const x = -(radius + offset) * Math.sin(phi) * Math.cos(theta);
    const z = (radius + offset) * Math.sin(phi) * Math.sin(theta);
    const y = (radius + offset) * Math.cos(phi);

    return new THREE.Vector3(x, y, z);
}

export function wrapCoordinates(lat, lon) {
    let newLat = lat;
    let newLon = lon;

    // Handle latitude wrapping over poles
    if (newLat > 90) {
        newLat = 180 - newLat;
        newLon += 180;
    } else if (newLat < -90) {
        newLat = -180 - newLat;
        newLon += 180;
    }

    // Handle longitude wrapping around the equator
    while (newLon > 180) newLon -= 360;
    while (newLon <= -180) newLon += 360;

    return { lat: newLat, lon: newLon };
}
