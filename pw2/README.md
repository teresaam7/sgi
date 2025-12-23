# SGI 2024/2025 - PW2: Underwater ecosystem

## Group T06G05
| Name             | Number    | E-Mail             |
| ---------------- | --------- | ------------------ |
| Diana Nunes         | 202208247 | up202208247@up.pt                |
| Sofia Gonçalves     | 202205020 | up202205020@up.pt                |
| Teresa Mascarenhas  | 202206828 | up202206828@up.pt                |

----
## Project Overview

### Scene Description

An interactive 3D underwater scene featuring a submarine exploration experience. The scene presents a rich marine environment with ocean floor, diverse marine life including fish, fish schools, axolotls, jellyfishes, corals, rocks, and seaweed. Players can control a detailed submarine equipped with spotlights, animated warning lights and a periscope HUD, while observing the vibrant ecosystem and interacting with objects in the environment.

### Main Elements
- Interactive submarine with user controls  
- Multiple camera systems (free-fly, fixed, submarine periscope HUD)  
- Underwater environment with dynamic video-textured background
- Multiple fish species with flocking and avoidance behaviors  
- Procedurally generated corals using stochastic L-Systems  
- Environmental obstacles with collision avoidance  
- Multi-level LOD system for complex objects  
- Advanced lighting, shaders, and particle systems  
- Interactive GUI for control scene and performance options  

## Main Features & Design Choices
- **Fish species**: Clownfish, Tang, Swordfish, Pufferfish  
- **Coral species**: Staghorn, Fan Lower, Fan, Brain  
- **Flocking behavior**: Boid-based cohesion, separation, and alignment  
- **Avoidance behaviors**: Fish react to submarine, corals, and obstacles  
- **Bounding Volume Hierarchy (BVH)**:  
  - Used for collision detection and object picking
  - Toggle of BVH via GUI
- **Object picking**: Mouse-based selection with visual highlight  
- **Level of Detail (LOD)**:
  - HIGH / MEDIUM / LOW representations for complex objects  
  - Distance-based switching for performance optimization  
- **Advanced textures**:
  - Bump and displacement mapping  
  - Mipmapping and anisotropic filtering  
  - Video textures
  - Procedural Perlin noise shader
- **Lighting & shadows**:
  - Underwater directional light
  - Submarine spotlight and flashing warning light  
- **Shaders & HUD**:
  - Periscope HUD with depth of field, color tint, lens dirt, and crosshair  
  - Submarine shield effect toggleable via GUI  
  - Real-time submarine coordinates display  
- **Particle systems**:
  - Marine snow with drifting motion  
  - Rising bubbles with distance-based LOD  
  - Interactive sand puffs on seabed clicks  


## Limitations and Issues

- Performance drops significantly when collision detection is enabled



## Work Distribution

All team members contributed equally to the project and worked on multiple aspects of its development.

Each member focused mainly on the following areas:

- **Diana**: Seaweed, axolotl, Level of Detail (LOD), avoidance behavior, textures, and bubbles.

- **Sofia**: Camera views, L-Systems corals, submarine, lighting, collisions, and particle systems.

- **Teresa**: Fish structure and animation, jellyfish, flocking behavior, BVH optimization, shaders and HUD.

In addition, all members contributed to code optimization, overall code organization, and general project improvements.


## Screenshots

### Main scene in different views

![Screenshot](screenshots/image1.png)
![Screenshot](screenshots/image2.png)
![Screenshot](screenshots/image3.png)
![Screenshot](screenshots/image4.png)



#### Fish schools
![Screenshot](screenshots/image14.png)

### Corals
![Screenshot](screenshots/image15.png)


### LOD
![Screenshot](screenshots/image16.png)


### Picking Manager
![Screenshot](screenshots/image8.png)
![Screenshot](screenshots/image9.png)


#### Video Textures
![Screenshot](screenshots/image12.png)
![Screenshot](screenshots/image13.png)

### Lighting & Shadows
![Screenshot](screenshots/image10.png)
![Screenshot](screenshots/image11.png)


### Shield effect
![Screenshot](screenshots/image5.png)



### Particle systems
![Screenshot](screenshots/image6.png)
![Screenshot](screenshots/image7.png)

