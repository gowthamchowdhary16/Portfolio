tsParticles.load("tsparticles", {
  background: {
    color: {
      value: "#0f172a"
    }
  },
  particles: {
    number: {
      value: 80
    },
    color: {
      value: "#3b82f6"
    },
    links: {
      enable: true,
      distance: 150,
      color: "#3b82f6",
      opacity: 0.3
    },
    move: {
      enable: true,
      speed: 2
    },
    size: {
      value: 3
    }
  },
  interactivity: {
    events: {
      onHover: {
        enable: true,
        mode: "grab"
      },
      onClick: {
        enable: true,
        mode: "push"
      }
    },
    modes: {
      grab: {
        distance: 180
      },
      push: {
        quantity: 4
      }
    }
  }
});

