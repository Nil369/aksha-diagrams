# Chapter 1: Classical Mechanics, Circuits & Ray Optics

## 1.1 Transient Response of a Series RC Network

```ad right width="48%" caption="Figure 1.1: Series Resistor-Capacitor Loop"
domain physics
size 520 210
line([80, 60], [150, 60], strokeWidth=2)
resistor([150, 60], [300, 60], label="$R = 10\,\Omega$")
line([300, 60], [430, 60], strokeWidth=2)
line([430, 60], [430, 150], strokeWidth=2)
capacitor([430, 150], [260, 150], label="$C = 470\,\mu F$")
line([260, 150], [80, 150], strokeWidth=2)
line([80, 150], [80, 60], strokeWidth=2)
text(115, 105, "$V_{in}$", fontSize=13)
```

When a constant DC potential $V_{\text{in}}$ is applied across a resistor $R$ and an uncharged capacitor $C$ connected in series, Kirchhoff's voltage law requires that the sum of resistive and capacitive voltage drops equals the source voltage at every instant:

`V_in = I(t) * R + Q(t) / C = R * (dQ/dt) + Q / C`

Solving this first-order linear differential equation with initial condition `Q(0) = 0` yields an exponential charging law governed by the **RC time constant** `tau = R * C`:

- At `t = tau`, the capacitor reaches **63.2%** of its final steady-state charge `Q_max = C * V_in`.
- At `t = 3 * tau`, charging is **95.0%** complete, while current `I(t) = (V_in / R) * exp(-t / tau)` decays correspondingly.
- After `t >= 5 * tau` (**99.3%**), the capacitor acts effectively as an open circuit for steady DC signals while still passing high-frequency AC components.

For the circuit values shown in **Figure 1.1** (`R = 10 Ohm`, `C = 470 uF`), the characteristic time constant is `tau = 4.7 ms`.

---

## 1.2 Simple Harmonic Motion & Restoring Dynamics

```ad left width="48%" caption="Figure 1.2: Hooke's Law Spring-Mass Oscillator"
domain physics
size 500 230
wall(40, 40, 150, orientation="vertical")
spring(from=[40, 115], to=[200, 115], coils=9, label="$k$")
mass(200, 81, 82, 68, label="$m$")
vector([282, 115], [415, 115], label="$F = -kx$", color="#ef4444")
math(241, 192, "\\omega_0 = \\sqrt{\\frac{k}{m}}", size=16)
```

According to **Hooke's Law**, displacing an elastic block of mass `m` by distance `x` from its static equilibrium position produces a linear restoring force `F = -kx` directed opposite to the displacement vector. Applying Newton's second law gives the canonical harmonic equation:

`m * (d^2x / dt^2) + k * x = 0`

Its general solution `x(t) = A * cos(omega_0 * t + phi)` oscillates with natural angular frequency `omega_0 = sqrt(k/m)` and period `T = 2 * pi * sqrt(m/k)`—remarkably independent of oscillation amplitude `A` in the linear elastic regime.

| Mechanical Quantity | Symbol | Expression | Physical Meaning |
| --- | --- | --- | --- |
| Angular frequency | `omega_0` | `sqrt(k / m)` | Radians swept per second |
| Total mechanical energy | `E` | `0.5 * k * A^2` | Sum of kinetic + elastic potential |
| Maximum velocity | `v_max` | `omega_0 * A` | Attained at equilibrium `x = 0` |
| Maximum acceleration | `a_max` | `omega_0^2 * A` | Attained at turning points `x = ±A` |

---

## 1.3 Underdamped Envelope & Viscous Dissipation

```ad center width="86%" caption="Figure 1.3: Underdamped Harmonic Decay with Exponential Envelope"
domain physics
size 580 250
waveform(type="damped", cycles=4, damping=0.42, title="Underdamped Oscillation (zeta < 1)")
```

Real mechanical and electrical resonators lose energy through viscous drag or ohmic resistance `b`, modifying the equation of motion to `m x'' + b x' + k x = 0`. Depending on the dimensionless damping ratio `zeta = b / (2 * sqrt(m * k))`, three regimes emerge:

1. **Underdamped (`zeta < 1`)**: Oscillatory motion decays within the exponential envelope `±A * exp(-gamma * t)` at slightly shifted frequency `omega_d = omega_0 * sqrt(1 - zeta^2)`.
2. **Critically damped (`zeta = 1`)**: The system returns to equilibrium in minimum time without overshoot—ideal for analog meter needles and door closers.
3. **Overdamped (`zeta > 1`)**: Viscous drag dominates, producing slow monotonic relaxation.

---

## 1.4 Ray Tracing Through a Converging Thin Lens

```ad right width="48%" caption="Figure 1.4: Principal Ray Convergence in a Convex Lens"
domain physics
size 540 245
rayOptics(element="convex-lens", focalLength=90, objectDist=155, title="Convex Lens Image Formation")
```

In geometric optics, paraxial rays from an object placed beyond the focal length `f` refract through a converging lens according to three principal construction rules:

- **Parallel ray**: Enters parallel to the principal optical axis and emerges through the far focal point `F'`.
- **Central ray**: Passes through the optical centre `O` with negligible lateral shift.
- **Focal ray**: Passes through the near focal point `F` and exits parallel to the optical axis.

The object distance `u`, image distance `v`, and focal length `f` satisfy the **Gaussian thin-lens equation** `1/f = 1/v - 1/u`, producing an inverted real image when `|u| > f` and an upright magnified virtual image when `|u| < f`.

---

## 1.5 Free-Body Decomposition on an Inclined Plane

```ad center width="82%" caption="Figure 1.5: Normal, Gravitational & Frictional Forces on a Ramp"
domain physics
size 540 265
freeBody(type="incline", angle=30, massLabel="$m$", friction=true, title="Inclined Plane Free-Body Analysis")
```

Resolving gravity `mg` parallel and perpendicular to an incline of angle `theta = 30°` decouples motion along the ramp from normal contact equilibrium: `N = mg * cos(theta)` balances the perpendicular component, while net down-slope acceleration `a = g * (sin(theta) - mu_k * cos(theta))` governs sliding once static friction is overcome.