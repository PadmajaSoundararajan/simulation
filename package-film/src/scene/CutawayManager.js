/**
 * CutawayManager - Makes vehicles and roofs transparent when parcel is inside/behind
 * Provides X-ray vision to always see the parcel
 */

import * as THREE from 'three';

export class CutawayManager {
  constructor(scene) {
    this.scene = scene;
    this.trackedObjects = new Map(); // Map of object -> { originalMaterials, isTransparent }
    this.transitionSpeed = 0.12;
  }

  /**
   * Register an object for cutaway management
   * @param {THREE.Object3D} object - The object (jet, truck, etc.)
   * @param {string} type - Object type for threshold selection
   */
  register(object, type = 'vehicle') {
    if (!object) return;

    const originalMaterials = new Map();

    // Store original materials
    object.traverse((child) => {
      if (child.isMesh && child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        originalMaterials.set(child.uuid, materials.map(m => ({
          transparent: m.transparent,
          opacity: m.opacity,
          depthWrite: m.depthWrite,
          side: m.side
        })));
      }
    });

    this.trackedObjects.set(object.uuid, {
      object,
      type,
      originalMaterials,
      currentOpacity: 1.0,
      targetOpacity: 1.0,
      isTransparent: false
    });
  }

  /**
   * Check if parcel is inside or behind an object
   * @param {THREE.Vector3} parcelPos - Parcel world position
   * @param {THREE.Object3D} object - Object to check
   * @param {THREE.Camera} camera - Current camera
   */
  isParcelOccluded(parcelPos, object, camera) {
    if (!object || !object.visible) return false;

    // Get object bounding box
    const box = new THREE.Box3().setFromObject(object);

    // Expand box slightly for safety margin
    box.expandByScalar(0.2);

    // Check if parcel is inside the bounding box
    const isInside = box.containsPoint(parcelPos);

    // Check if object is between camera and parcel
    const cameraToParcel = parcelPos.clone().sub(camera.position);
    const cameraToObject = box.getCenter(new THREE.Vector3()).sub(camera.position);

    const parcelDist = cameraToParcel.length();
    const objectDist = cameraToObject.length();

    // Object is in front of parcel
    const isBetween = objectDist < parcelDist * 0.95;

    // Check if camera-parcel line passes through object
    const ray = new THREE.Ray(camera.position, cameraToParcel.normalize());
    const intersects = ray.intersectsBox(box);

    return isInside || (isBetween && intersects);
  }

  /**
   * Update all tracked objects based on parcel position
   * @param {THREE.Vector3} parcelPos - Parcel world position
   * @param {THREE.Camera} camera - Current camera
   * @param {number} t - Animation time
   */
  update(parcelPos, camera, t) {
    for (const [uuid, data] of this.trackedObjects) {
      const { object, originalMaterials } = data;

      if (!object || !object.parent) {
        // Object removed from scene
        this.trackedObjects.delete(uuid);
        continue;
      }

      // Check occlusion
      const shouldBeTransparent = this.isParcelOccluded(parcelPos, object, camera);
      data.targetOpacity = shouldBeTransparent ? 0.25 : 1.0;

      // Smooth transition
      data.currentOpacity += (data.targetOpacity - data.currentOpacity) * this.transitionSpeed;

      // Apply to materials
      const needsTransparency = data.currentOpacity < 0.98;

      object.traverse((child) => {
        if (child.isMesh && child.material) {
          const originals = originalMaterials.get(child.uuid);
          if (!originals) return;

          const materials = Array.isArray(child.material) ? child.material : [child.material];

          materials.forEach((mat, i) => {
            const orig = originals[i];
            if (!orig) return;

            if (needsTransparency) {
              mat.transparent = true;
              mat.opacity = data.currentOpacity;
              mat.depthWrite = data.currentOpacity > 0.5;
              mat.side = THREE.DoubleSide;
              mat.needsUpdate = true;
            } else if (data.isTransparent) {
              // Restore original
              mat.transparent = orig.transparent;
              mat.opacity = orig.opacity;
              mat.depthWrite = orig.depthWrite;
              mat.side = orig.side;
              mat.needsUpdate = true;
            }
          });
        }
      });

      data.isTransparent = needsTransparency;
    }
  }

  /**
   * Register common scene objects
   */
  registerSceneObjects(airport, uldDock, cityLanes, logisticsHub) {
    // Jet
    if (airport) {
      const jet = airport.getJet();
      if (jet) this.register(jet, 'jet');
    }

    // Tug and ULD
    if (uldDock) {
      const tug = uldDock.getTug();
      if (tug) this.register(tug, 'tug');
    }

    // Trucks
    if (cityLanes) {
      const trucks = cityLanes.getTrucks();
      if (trucks) {
        trucks.forEach((truck, i) => this.register(truck, `truck_${i}`));
      }
    }

    // Vans and hub buildings
    if (logisticsHub) {
      const vans = logisticsHub.getVans();
      if (vans) {
        vans.forEach((van, i) => this.register(van, `van_${i}`));
      }
    }
  }

  /**
   * Force all objects to be fully opaque
   */
  resetAll() {
    for (const data of this.trackedObjects.values()) {
      data.targetOpacity = 1.0;
      data.currentOpacity = 1.0;
    }
  }
}
