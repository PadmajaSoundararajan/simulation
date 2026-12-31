import * as THREE from 'three';
import layout from '../layout.json';
import { materials, COLORS, createCarMaterial } from '../Materials.js';

export class CityLeft {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'cityLeft';

    this.createRoads();
    this.createBuildings();
    this.createCars();

    scene.add(this.group);
  }

  createRoads() {
    const city = layout.cityLeft;

    // Main vertical roads
    city.roads.forEach(road => {
      const roadGeom = new THREE.PlaneGeometry(road.width, road.length);
      const roadMesh = new THREE.Mesh(roadGeom, materials.road);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.position.set(road.x + road.width / 2, 0.01, road.length / 2);
      roadMesh.receiveShadow = true;
      this.group.add(roadMesh);

      // Road markings (center line)
      const lineGeom = new THREE.PlaneGeometry(0.01, road.length * 0.9);
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const centerLine = new THREE.Mesh(lineGeom, lineMat);
      centerLine.rotation.x = -Math.PI / 2;
      centerLine.position.set(road.x + road.width / 2, 0.015, road.length / 2);
      this.group.add(centerLine);
    });

    // Horizontal cross streets
    const crossStreets = [
      { z: 1.5, length: 3.0 },
      { z: 3.0, length: 3.0 },
      { z: 4.5, length: 2.5 },
      { z: 5.8, length: 2.0 }
    ];

    crossStreets.forEach(street => {
      const roadGeom = new THREE.PlaneGeometry(street.length, 0.25);
      const roadMesh = new THREE.Mesh(roadGeom, materials.road);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.position.set(street.length / 2, 0.01, street.z);
      roadMesh.receiveShadow = true;
      this.group.add(roadMesh);
    });
  }

  createBuildings() {
    const city = layout.cityLeft;
    const buildingDefs = layout.buildings;

    // Helper to create a building with windows
    const createBuilding = (config, position, color) => {
      const bldgGroup = new THREE.Group();
      bldgGroup.name = config.name || 'building';

      const w = config.width || buildingDefs.small.width;
      const d = config.depth || buildingDefs.small.depth;
      const h = config.height || buildingDefs.small.height;

      // Main structure
      const bodyGeom = new THREE.BoxGeometry(w, h, d);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: color || COLORS.buildingWall,
        roughness: 0.6
      });
      const body = new THREE.Mesh(bodyGeom, bodyMat);
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      bldgGroup.add(body);

      // Roof
      const roofGeom = new THREE.BoxGeometry(w + 0.02, 0.02, d + 0.02);
      const roof = new THREE.Mesh(roofGeom, materials.roof);
      roof.position.y = h + 0.01;
      roof.castShadow = true;
      bldgGroup.add(roof);

      // Windows (front face)
      const windowRows = Math.floor(h / 0.15);
      const windowCols = Math.max(1, Math.floor(w / 0.12));

      for (let row = 0; row < windowRows; row++) {
        for (let col = 0; col < windowCols; col++) {
          const isLit = Math.random() > 0.3;
          const winGeom = new THREE.PlaneGeometry(0.06, 0.08);
          const winMat = isLit ? materials.windowLit : materials.windowOff;
          const win = new THREE.Mesh(winGeom, winMat);
          win.position.set(
            -w / 2 + 0.08 + col * 0.12,
            0.1 + row * 0.15,
            d / 2 + 0.01
          );
          bldgGroup.add(win);
        }
      }

      bldgGroup.position.set(position.x, 0, position.z);
      return bldgGroup;
    };

    // Residential area (top-left of city)
    const residential = createBuilding(
      { name: 'residential', width: 0.8, depth: 0.6, height: 0.7 },
      { x: 0.5, z: 5.5 },
      COLORS.residential
    );
    this.group.add(residential);

    // Additional residential buildings
    const residentialSmall = createBuilding(
      { name: 'residential2', ...buildingDefs.small },
      { x: 1.5, z: 5.6 },
      COLORS.residential
    );
    this.group.add(residentialSmall);

    // Civic & Retail
    const civicRetail = createBuilding(
      { name: 'civicRetail', width: 1.0, depth: 0.6, height: 0.6 },
      { x: 0.6, z: 4.5 },
      COLORS.commercial
    );
    this.group.add(civicRetail);

    // Supermarket
    const supermarket = createBuilding(
      { name: 'supermarket', ...buildingDefs.small, height: 0.45 },
      { x: 0.4, z: 3.6 },
      0xdddddd
    );
    this.group.add(supermarket);

    // Hospital & Pharmacy
    const hospital = createBuilding(
      { name: 'hospital', ...buildingDefs.hospital },
      { x: 0.4, z: 2.6 },
      COLORS.healthcare
    );
    // Add red cross
    const crossH = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xff0000 })
    );
    crossH.position.set(0, 0.8, buildingDefs.hospital.depth / 2 + 0.02);
    hospital.add(crossH);
    const crossV = new THREE.Mesh(
      new THREE.PlaneGeometry(0.04, 0.15),
      new THREE.MeshBasicMaterial({ color: 0xff0000 })
    );
    crossV.position.set(0, 0.8, buildingDefs.hospital.depth / 2 + 0.02);
    hospital.add(crossV);
    this.group.add(hospital);

    // Fire Station
    const fireStation = createBuilding(
      { name: 'fireStation', width: 0.5, depth: 0.5, height: 0.5 },
      { x: 0.4, z: 1.6 },
      COLORS.fireStation
    );
    // Fire station bay door
    const bayDoor = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.3),
      new THREE.MeshBasicMaterial({ color: 0x222222 })
    );
    bayDoor.position.set(0, 0.15, 0.26);
    fireStation.add(bayDoor);
    this.group.add(fireStation);

    // Indian Restaurant
    const restaurant = createBuilding(
      { name: 'indianRestaurant', width: 0.4, depth: 0.35, height: 0.35 },
      { x: 2.0, z: 2.8 },
      0xcc6633
    );
    this.group.add(restaurant);

    // Industrial zone (bottom)
    for (let i = 0; i < 3; i++) {
      const industrial = createBuilding(
        { name: `industrial_${i}`, width: 0.5, depth: 0.5, height: 0.4 },
        { x: 0.4 + i * 0.7, z: 0.6 },
        COLORS.industrial
      );
      this.group.add(industrial);
    }

    // Additional shops and retail
    const shops = [
      { x: 1.6, z: 4.4, w: 0.35, d: 0.3, h: 0.35 },
      { x: 2.1, z: 4.4, w: 0.35, d: 0.3, h: 0.4 },
      { x: 1.6, z: 3.5, w: 0.4, d: 0.35, h: 0.35 },
      { x: 2.2, z: 3.5, w: 0.35, d: 0.35, h: 0.3 }
    ];

    shops.forEach((shop, i) => {
      const bldg = createBuilding(
        { name: `shop_${i}`, width: shop.w, depth: shop.d, height: shop.h },
        { x: shop.x, z: shop.z },
        COLORS.commercial
      );
      this.group.add(bldg);
    });
  }

  createCars() {
    const c = layout.vehicles.car;

    // Place cars along roads
    const carPositions = [
      { x: 1.2, z: 2.0, rot: 0 },
      { x: 1.2, z: 3.5, rot: Math.PI },
      { x: 2.4, z: 1.8, rot: 0 },
      { x: 2.4, z: 4.0, rot: Math.PI },
      { x: 0.8, z: 1.5, rot: Math.PI / 2 },
      { x: 1.8, z: 3.0, rot: -Math.PI / 2 }
    ];

    carPositions.forEach((pos, i) => {
      const carGroup = new THREE.Group();
      carGroup.name = `car_${i}`;

      // Car body
      const bodyGeom = new THREE.BoxGeometry(c.width, c.height * 0.6, c.depth);
      const body = new THREE.Mesh(bodyGeom, createCarMaterial());
      body.position.y = c.height * 0.3;
      body.castShadow = true;
      carGroup.add(body);

      // Car cabin
      const cabinGeom = new THREE.BoxGeometry(c.width * 0.6, c.height * 0.4, c.depth * 0.5);
      const cabin = new THREE.Mesh(cabinGeom, createCarMaterial());
      cabin.position.y = c.height * 0.7;
      cabin.castShadow = true;
      carGroup.add(cabin);

      // Wheels
      const wheelGeom = new THREE.CylinderGeometry(0.012, 0.012, 0.01, 6);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222 });

      [
        [c.width / 2 + 0.005, c.depth / 3],
        [c.width / 2 + 0.005, -c.depth / 3],
        [-c.width / 2 - 0.005, c.depth / 3],
        [-c.width / 2 - 0.005, -c.depth / 3]
      ].forEach(([x, z]) => {
        const wheel = new THREE.Mesh(wheelGeom, wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, 0.012, z);
        carGroup.add(wheel);
      });

      // Headlights
      const lightGeom = new THREE.SphereGeometry(0.006, 4, 4);
      const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffcc });

      [-0.03, 0.03].forEach(xOff => {
        const headlight = new THREE.Mesh(lightGeom, lightMat);
        headlight.position.set(xOff, c.height * 0.3, c.depth / 2 + 0.005);
        carGroup.add(headlight);
      });

      carGroup.position.set(pos.x, 0, pos.z);
      carGroup.rotation.y = pos.rot;
      this.group.add(carGroup);
    });
  }
}
