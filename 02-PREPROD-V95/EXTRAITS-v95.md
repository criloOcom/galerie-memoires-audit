# Extraits de la pré-production v95 — à comparer avec la bêta

Source : /home/debian/apps-script/catalogue-interface/Visite3D.html (191 982 octets, 20/11/2026).

## 1. Circuits de sol (le point FAIL de l'audit)

Ruban de 18 cm, pastilles de 32 cm, routes de salle en salle.

```js
    var yParCircuit = { or: 0.0067, emeraude: 0.0070, carmin: 0.0073 };
    function ajouterRuban(circuit, hex, x1, z1, x2, z2, roomId) {
      var dx = x2 - x1, dz = z2 - z1;
      var len = Math.hypot(dx, dz);
      if (len < 0.05) return;
      var geom = new THREE.PlaneGeometry(0.18, len);
      if (geom.attributes && geom.attributes.uv) {
        var uv = geom.attributes.uv;
        uv.setXY(0, len, 0);
        uv.setXY(1, len, 1);
        uv.setXY(2, 0, 0);
        uv.setXY(3, 0, 1);
        uv.needsUpdate = true;
      }
      var mesh = new THREE.Mesh(geom, matRuban(hex));
      var yBase = yParCircuit[circuit] || 0.0070;
      mesh.position.set((x1 + x2) * 0.5, yBase, (z1 + z2) * 0.5);
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = Math.atan2(-(dx / len), -(dz / len));
      mesh.userData = { type: 'guidage-sol', circuit: circuit, couleur: hex, roomId: roomId || '' };
      groupe.add(mesh);
      lignesGuidageSol.push({
        circuit: circuit,
        couleur: hex,
        x1: x1, z1: z1, x2: x2, z2: z2,
        roomId: roomId || '',
        mesh: mesh
      });
    }
```

### Routes déclarées

```js
    var pHallWest = porteEntre(rHall.id, 'SAL-008');
    if (pHallWest) {
      tracerDepuisNoeud('or', '#D4A84F', ['SAL-001', 'SAL-008', 'SAL-009', 'SAL-010', 'SAL-011', 'SAL-002'], {
        pts: [
          { x: medX - 0.22, z: medZ },
          { x: medX - 0.85, z: rHall.zM + offHallZ },
          { x: rHall.xM - Math.min(3.85, rHall.wM * 0.34), z: rHall.zM + offHallZ },
          pHallWest
        ]
      });
    }

    // Ligne 2 — Circuit Émeraude (#2E7D5B) en boucle complète (sans impasse via JON-028 SAL-014 ↔ SAL-018)
    var pHallNorth = porteEntre(rHall.id, 'SAL-002');
    if (pHallNorth) {
      var r2 = roomsById['SAL-002'], r12 = roomsById['SAL-012'];
      var p2_12 = porteEntre('SAL-002', 'SAL-012');
      tracerPolyligne('emeraude', '#2E7D5B', [{ x: medX, z: medZ - 0.14 }, pHallNorth], rHall.id);
      if (r2 && p2_12) {
        // Passage droit direct de la baie Sud vers l'arche Nord sous le banc central de SAL-002
        tracerPolyligne('emeraude', '#2E7D5B', [pHallNorth, p2_12], 'SAL-002');
        if (r12) {
          var off12X = Math.min(1.42, r12.wM * 0.24);
          var off12Z = Math.min(1.42, r12.dM * 0.24);
          var hub12 = { x: r12.xM - off12X, z: r12.zM + off12Z };
          tracerPolyligne('emeraude', '#2E7D5B', [p2_12, hub12], 'SAL-012');
          ajouterDisque('emeraude', '#2E7D5B', hub12.x, hub12.z, 'SAL-012');

          var p12_13 = porteEntre('SAL-012', 'SAL-013');
          if (p12_13) {
            tracerDepuisNoeud('emeraude', '#2E7D5B', ['SAL-012', 'SAL-013', 'SAL-014', 'SAL-018'], {
              pts: [hub12, p12_13]
            });
          }
          var p12_15 = porteEntre('SAL-012', 'SAL-015');
          if (p12_15) {
            tracerDepuisNoeud('emeraude', '#2E7D5B', ['SAL-012', 'SAL-015', 'SAL-019', 'SAL-018', 'SAL-021', 'SAL-022', 'SAL-023', 'SAL-024', 'SAL-016', 'SAL-017'], {
              pts: [hub12, { x: r12.xM - off12X, z: r12.zM - off12Z }, p12_15]
            });
          }
        }
      } else if (r2) {
        var pFin2 = waypointTerminal(r2, pHallNorth);
        tracerPolyligne('emeraude', '#2E7D5B', [pHallNorth, pFin2], 'SAL-002');
        ajouterDisque('emeraude', '#2E7D5B', pFin2.x, pFin2.z, 'SAL-002');
      }
    }

    // Ligne 3 — Circuit Carmin (#B84A39) rejoignant l'Atelier II via JON-027 (plus d'impasse en SAL-020)
    var pHallEast = porteEntre(rHall.id, 'SAL-003');
    if (pHallEast) {
      tracerDepuisNoeud('carmin', '#B84A39', ['SAL-001', 'SAL-003', 'SAL-004', 'SAL-005', 'SAL-006', 'SAL-007', 'SAL-020', 'SAL-017'], {
        pts: [
          { x: medX + 0.22, z: medZ },
          { x: medX + 0.85, z: rHall.zM + offHallZ },
          { x: rHall.xM + Math.min(3.85, rHall.wM * 0.34), z: rHall.zM + offHallZ },
          pHallEast
```

## 2. Cadre de porte (chambranle) de la v95

Deux montants + linteau, largeur 11 cm, profondeur 3,2 cm, couleur ardoise 0x3b4046.

```js
    var cw = 0.11;
    var cd = 0.032;
    var nOff = cd * 0.5;
    var repC = tangenteEtNormale(orientation);
    [doorStart - cw * 0.5, doorEnd + cw * 0.5].forEach(function (uPos) {
      var pC = pointMurVersMonde(r, orientation, uPos);
      var mont = new THREE.Mesh(new THREE.BoxGeometry(cw, doorH + cw, cd), matChambranle);
      mont.position.set(pC.x + repC.nx * nOff, (doorH + cw) * 0.5, pC.z + repC.nz * nOff);
      if (orientation === 'south') mont.rotation.y = Math.PI;
      else if (orientation === 'east') mont.rotation.y = -Math.PI / 2;
      else if (orientation === 'west') mont.rotation.y = Math.PI / 2;
      mont.userData = { type: 'chambranle-porte', roomId: r.id, orient: orientation };
      groupe.add(mont);
    });
    var linteauW = (doorEnd - doorStart) + cw * 2;
    var pL = pointMurVersMonde(r, orientation, (doorStart + doorEnd) * 0.5);
    var linteau = new THREE.Mesh(new THREE.BoxGeometry(linteauW, cw, cd), matChambranle);
    linteau.position.set(pL.x + repC.nx * nOff, doorH + cw * 0.5, pL.z + repC.nz * nOff);
    if (orientation === 'south') linteau.rotation.y = Math.PI;
    else if (orientation === 'east') linteau.rotation.y = -Math.PI / 2;
    else if (orientation === 'west') linteau.rotation.y = Math.PI / 2;
    linteau.userData = { type: 'chambranle-porte', roomId: r.id, orient: orientation };
    groupe.add(linteau);
  }

  function construireLissesBassesSalle(r, doorBoundsParOrient) {
    // Lisses basses de mise à distance (style Louvre Sully 38/63/66 & Richelieu 828) dans TOUTES les salles du musée
    if (!r) return;
    var matBarre = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.36, metalness: 0.62 });
```

## 3. Plinthe de la v95

Plinthe plate de 14 cm à 4 mm du mur (la v95 n'a pas de plinthe en relief).

```js
    if (hasPlinth && matPlinthe) {
      var pPt = pointMurVersMonde(r, orientation, midU);
      var gPl = new THREE.PlaneGeometry(segLen, 0.14);
      appliquerUvMetriqueEtAo(gPl, 0, Math.max(1, segLen / 1.4), 0, 1, 0, 1, 0, 1);
      var pl = new THREE.Mesh(gPl, matPlinthe);
      pl.position.set(
        pPt.x + (orientation === 'east' ? -0.004 : orientation === 'west' ? 0.004 : 0),
        0.07,
        pPt.z + (orientation === 'north' ? 0.004 : orientation === 'south' ? -0.004 : 0)
      );
      pl.rotation.y = mesh.rotation.y;
      groupe.add(pl);
    }
  }

  function ajouterEmbrasure(r, orientation, doorStart, doorEnd, doorH, matCadre) {
```

## 4. Joystick tactile de la v95

HTML lignes 33-35 ; CSS classe .visite-joystick ; JS à partir de la ligne 4075.

```html
  <div class="visite-joystick" id="visiteJoystick" aria-label="Joystick de déplacement">
    <div class="visite-joystick-knob" id="visiteJoystickKnob"></div>
  </div>
```

## 5. Ce que la bêta doit égaler ou dépasser

- Circuits : rubans 18 cm + pastilles, pas trois bandes droites.
- Cadre : un seul tunnel, centré sur l'épaisseur du mur.
- Plinthe : relief continu, arrêt dans le cadre.
- Joystick : présent, utilisable, visible.
- Profondeur : pas de fond de couloir blanc.
