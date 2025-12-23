# SGI 2024/2025 - PW2: Interactive Underwater Scene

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

**Main Elements:**
- Interactive submarine with controls
- Multiple camera systems
- Procedurally generated terrain with rocks and corals
- Corals generated using Stochastic L-Systems
- Multiple fish species with flocking behavior
- Ocean floor with dynamic video sphere background
- Environmental obstacles and collision avoidance
- LOD multi-level for complex objects
- Interactive GUI to control scene properties.


## Main Features & Design Choices

### Camera Views
Eight distinct camera configurations:
- **Free Fly**: Unrestricted camera movement with mouse look
- **Mouse Control**: Orbit-based camera around scene center
- **Submarine View**: First-person perspective from submarine cockpit
- **Fixed Aquarium Views**: 5 fixed positions (Front, Back, Left, Right, Inside) for panoramic observation

#### Controls in Free Fly and Submarine View
   - **WASD (Free Fly and Submarine View)**: Submarine movement (Forward/Backward/Rotate)
   - **Space/Ctrl**: Submarine vertical movement
   - **Mouse (Free Fly and Mouse Control)**: Look around
   - **Mouse Click**: Select object or interact with scene


### Fish
- 3D fish model with articulated body and fins  
- Skeletal mesh with bones for head, body, and tail 
- Multiple fish species: Clownfish, Tang, Swordfish, Pufferfish 
- Realistic swimming animation via bone oscillation  


### Stochastic L-Systems
- 3D coral models generated using stochastic L-Systems  
- Multiple coral species: Staghorn, Fan_lower, Fan, Brain  
- Customizable parameters: iterations, branch length, angle variation, length factor  
- Realistic branching patterns with probabilistic rules


- **Level of Detail (LOD)**: Implemented multi-level LOD management for all complex objects (HIGH, MEDIUM, LOW).
- **Bounding Volume Hierarchy (BVH)**: 
- **Fish Flocking Algorithm:** Boid-inspired flocking with cohesion, separation, and alignment forces
- **Avoidance Behaviors:** Submarine threat detection and panic response for moving creatures


### Submarine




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





## Limitations and Issues

- Performance drops significantly when collision detection is enabled



## Work Distribution

All team members contributed equally to the project and worked on multiple aspects of its development.

Each member focused mainly on the following areas:

- **Diana**: Seaweed, axolotl, Level of Detail (LOD), avoidance behavior, textures, and bubbles.

- **Sofia**: Camera views, L-Systems corals, submarine, lighting, collisions, and particle systems.

- **Teresa**: Fish structure and animation, jellyfish, flocking behavior, BVH optimization, shaders and HUD.

In addition, all members contributed to code optimization, overall code organization, and general project improvements.
