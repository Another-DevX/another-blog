---
title: 'Relativistic Chaos in the Anisotropic Harmonic Oscillator'
description: 'A research note on relativistic coupling, Poincaré sections, and Lyapunov exponents in the anisotropic harmonic oscillator.'
publishDate: '2026-12-10'
tags: ['Physics', 'Special Relativity', 'Dynamical Systems', 'Numerical Methods']
draft: true
---

**Chaos Induced by Special Relativity in the Anisotropic Harmonic Oscillator**

José Luis Manco Velásquez\
Instituto de Física, Universidad de Antioquia, Medellín, Colombia

## Introduction

The Newtonian harmonic oscillator with a separable quadratic potential is integrable. In the relativistic regime, the nonlinear relation between energy and momentum couples the degrees of freedom even when the potential remains separable. Vieira and Michtchenko found chaotic regions in the two-dimensional anisotropic relativistic oscillator \[[1](#ref-vieira2018)\].

Here we extend the model to three dimensions to study how energy and anisotropy affect the onset of chaos. We analyze the equations of motion, Poincaré sections, and the largest Lyapunov exponent.

## Theoretical Development

### Newtonian Harmonic Oscillator

Consider a particle of mass $m$ subject to the potential

<span id="eq-potential"></span>

$$
V(x,y,z)=\frac{1}{2}(k_xx^2+k_yy^2+k_zz^2),
\tag{1}
$$

with $k_x,k_y,k_z>0$. The Lagrangian and conjugate momenta are

$$
\begin{aligned}
L&=\frac{m}{2}\dot q_k\dot q^k-\frac{1}{2}k_kq_kq^k, && \qquad \text{(2)} \\
p_k&=\frac{\partial L}{\partial\dot q^k}=m\dot q_k. && \qquad \text{(3)}
\end{aligned}
$$

The Legendre transformation gives

<span id="eq-H-newton"></span>

$$
H=p_k\dot q^k-L
    =\frac{p_kp^k}{2m}+\frac{1}{2}k_kq_kq^k.
\tag{4}
$$

Hamilton's equations are

$$
\begin{aligned}
\frac{\partial H}{\partial p_k}&=\dot q^k=\frac{p^k}{m}, && \qquad \text{(5)} \\
\frac{\partial H}{\partial q^k}&=-\dot p_k=k_kq_k. && \qquad \text{(6)}
\end{aligned}
$$

The equations are decoupled, with solutions

$$
q^k(t)=A^k\cos(\omega_k t+\phi_k),\qquad
    \omega_k=\sqrt{\frac{k_k}{m}}.
\tag{7}
$$

The individual mode energies

$$
E_k=\frac{p_kp^k}{2m}+\frac{k_kq_kq^k}{2},
\tag{8}
$$

satisfy $\{E_k,H\}=0$ and $\{E_k,E_l\}=0$. The system has three integrals in involution that are independent almost everywhere and is therefore Liouville integrable.

### Relativistic Harmonic Oscillator

In Minkowski spacetime we introduce an effective four-potential $A_\mu=(V,\mathbf{0})$ in the reference frame of the oscillator. The action is \[[2](#ref-landau)\]

$$
S=-mc\int ds-\frac{1}{c}\int A_\mu dx^\mu
    =-mc\int ds-\int V\,dt.
\tag{9}
$$

This choice models an external vector interaction. The Lagrangian and conjugate momenta are

$$
\begin{aligned}
L&=-mc^2\sqrt{1-\frac{\dot q_k\dot q^k}{c^2}}
    -\frac{1}{2}k_kq_kq^k, && \qquad \text{(10)} \\
p_k&=\gamma m\dot q_k,
    \qquad \gamma=\sqrt{1+\frac{p_kp^k}{m^2c^2}}. && \qquad \text{(11)}
\end{aligned}
$$

The Legendre transformation gives

<span id="eq-H-relativista"></span>

$$
H=\sqrt{m^2c^4+c^2p_kp^k}+\frac{1}{2}k_kq_kq^k.
\tag{12}
$$

Hamilton's equations are

<span id="eq-motion"></span>

$$
\begin{aligned}
\dot q^k&=\frac{c^2p^k}{\sqrt{m^2c^4+c^2p_lp^l}}, && \qquad \text{(13)} \\
\dot p_k&=-k_kq_k. && \qquad \text{(14)}
\end{aligned}
$$

The dependence of $\dot q^k$ on all components of the momentum couples the equations. Since $H$ has no explicit time dependence, $dH/dt=\{H,H\}=0$.

### Relativistic Coupling

In the limit $p_kp^k\ll m^2c^2$, we expand the Hamiltonian in powers of $p/(mc)$ and obtain

$$
\begin{aligned}
H&=mc^2\sqrt{1+\frac{p_kp^k}{m^2c^2}}+V && \qquad \text{(15)} \\
&\simeq mc^2+\frac{p_kp^k}{2m}+V
     -\frac{(p_kp^k)^2}{8m^3c^2}. && \qquad \text{(16)}
\end{aligned}
$$

Identifying the Newtonian Hamiltonian $H_0$, we can write

$$
H=H_0+mc^2-\frac{(p_kp^k)^2}{8m^3c^2}
    +\mathcal O(c^{-4}).
\tag{17}
$$

The relativistic correction introduces the cross terms

$$
-\frac{p_x^2p_y^2+p_x^2p_z^2+p_y^2p_z^2}
    {4m^3c^2},
\tag{18}
$$

which couple the degrees of freedom of the system.

In particular, the Newtonian mode energies satisfy

$$
\dot E_k=\{E_k,H\}
    =\frac{k_kq_kp^k}{m}(\gamma^{-1}-1),
\tag{19}
$$

so they are generally no longer conserved individually.

## Characterization of Chaos

Consider two initially nearby trajectories in phase space, described by $\mathbf Z=(\mathbf q,\mathbf p)$ and $\mathbf Z+\delta\mathbf Z$, where $\delta\mathbf Z$ is an infinitesimal perturbation.

To characterize the exponential growth of the perturbation,

$$
\|\delta\mathbf Z(t)\|
    \sim \|\delta\mathbf Z(0)\|e^{\lambda t},
\tag{20}
$$

we define the Lyapunov exponent \[[3](#ref-strogatz)\]

<span id="eq-lyapunov"></span>

$$
\lambda=\lim_{t\to\infty}\frac{1}{t}
    \ln\frac{\|\delta\mathbf Z(t)\|}
    {\|\delta\mathbf Z(0)\|}.
\tag{21}
$$

A perturbation with a generic initial direction yields the largest Lyapunov exponent. A value $\lambda_{\max}>0$ indicates exponential instability, whereas bounded regular trajectories are expected to have $\lambda_{\max}=0$.

We also construct Poincaré sections by recording trajectory crossings through

<span id="eq-poincare"></span>

$$
\Sigma=\{(\mathbf q,\mathbf p):
    y=0,\ p_y>0,\ H=E\}.
\tag{22}
$$

In the two-dimensional case ($z=p_z=0$), the section is represented in the $(x,p_x)$ plane, as in Ref. \[[1](#ref-vieira2018)\]. In three dimensions the section is four-dimensional and is represented by its $(x,p_x)$ and $(z,p_z)$ projections.

Lyapunov exponents complement the interpretation of these projections, since a scatter of points need not indicate chaos.

## Numerical Methods

Defining $\omega_x=\sqrt{k_x/m}$, we introduce the dimensionless variables

$$
\tilde t=\omega_xt,\qquad
    \tilde q^k=\frac{\omega_xq^k}{c},\qquad
    \tilde p_k=\frac{p_k}{mc}.
\tag{23}
$$

The system parameters are

$$
\alpha=\frac{k_y}{k_x},\qquad
    \beta=\frac{k_z}{k_x},\qquad
    \mathcal E=\frac{H}{mc^2}.
\tag{24}
$$

The equations of motion are integrated numerically using DOP853. Implementation and numerical validation details are given in the accompanying notebook. Hereafter we omit the tildes on the dimensionless variables.

## Results and Discussion

### Comparison of Newtonian and Relativistic Dynamics

Fig. [1](#fig-phase-portrait) shows the projection of the trajectories onto the $(x,p_x)$ plane for both models. In the Newtonian case, conservation of the individual mode energies confines the trajectories to ellipses. In the relativistic case, coupling between the degrees of freedom changes these trajectories, revealing the loss of individual mode energy conservation.

<span id="fig-phase-portrait"></span>

<!-- Source artwork: figures/phase_portrait_comparison.png -->

**Figure 1.** Phase portraits projected onto $(x,p_x)$ for the Newtonian and relativistic oscillators, with $\alpha=1.5$.

This difference is also apparent in the Poincaré sections of Fig. [2](#fig-poincare-comparison). The Newtonian system exhibits concentric invariant curves, whereas the relativistic system exhibits stability islands and structures associated with resonances and separatrices.

<span id="fig-poincare-comparison"></span>

<!-- Source artwork: figures/poincare_2d_comparison.png -->

**Figure 2.** Poincaré sections for the Newtonian ($H_0=29$) and relativistic ($H=30$) oscillators, with $\alpha=1.5$ and the same mechanical energy after excluding the rest energy.

The appearance of these structures marks a qualitative change in the dynamics. On its own it provides insufficient evidence of chaos.

### Two-Dimensional Dynamics

For $\alpha=1.5$ and $\mathcal E=30$, the Poincaré section in Fig. [3](#fig-poincare2d) qualitatively reproduces the structures reported by Vieira and Michtchenko \[[1](#ref-vieira2018)\].

The enlargement around the origin reveals a region of scattered points near the separatrix of the hyperbolic fixed point. The coexistence of this region with invariant curves shows that the instability is localized in phase space.

<span id="fig-poincare2d"></span>

<!-- Source artwork: figures/poincare_2d.png -->

**Figure 3.** Poincaré section of the two-dimensional relativistic oscillator and an enlargement around the central hyperbolic fixed point.

<span id="fig-lyapunov"></span>

<!-- Source artwork: figures/lyapunov_convergence.png -->

**Figure 4.** Temporal convergence of the largest Lyapunov exponent for selected trajectories at $\mathcal E=30$. The dotted line represents a decay proportional to $\ln(T)/T$.

<span id="fig-poincare3d"></span>

<!-- Source artwork: figures/poincare_3d.png -->

**Figure 5.** $(x,p_x)$ and $(z,p_z)$ projections of Poincaré sections for different anisotropies at energy $\mathcal E=30$.

### Three-Dimensional Dynamics

Fig. [5](#fig-poincare3d) shows projections of the Poincaré sections for isotropic, axially symmetric, and fully anisotropic configurations.

As the symmetry of the potential is progressively broken, the projections exhibit more complex structures. Given the dimensionality of the section, the scatter in these projections cannot directly distinguish regular from chaotic motion.

To characterize the dynamics quantitatively, Fig. [4](#fig-lyapunov) shows the time evolution of the largest Lyapunov exponent for different trajectories.

The isotropic, axially symmetric, and generic anisotropic trajectories exhibit decay consistent with $\lambda(T)\propto\ln(T)/T$, as expected for regular motion.

The three-dimensional trajectory near the $z$ axis, with $\alpha=1.5$ and $\beta=2$, retains a positive exponent of approximately $7.16\times10^{-3}$ up to $T=20000$, providing evidence of persistent exponential instability.

The coexistence of regular and unstable trajectories for the same configuration shows that the onset of chaos also depends on the initial conditions.

### Dependence on Energy and Anisotropy

To study the influence of energy and anisotropy, the largest Lyapunov exponents were computed for 12 trajectories per configuration, with an integration time of $T=10000$. The results are given in Table [1](#tab-barrido).

<span id="tab-barrido"></span>

**Table 1.** Median and maximum Lyapunov exponents for 12 trajectories per configuration. The exponents are expressed in units of $\omega_x$.

| $\alpha$ | $\beta$ | $\mathcal E$ | Median | Maximum |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 30 | 0.00068 | 0.00083 |
| 1 | 1.5 | 30 | 0.00075 | 0.00084 |
| 1.5 | 2 | 1.01 | 0.00033 | 0.00041 |
| 1.5 | 2 | 5 | 0.00080 | 0.00259 |
| 1.5 | 2 | 30 | 0.00071 | 0.00977 |
| 1.5 | 2 | 100 | 0.00092 | 0.00655 |

In the weakly relativistic regime ($\mathcal E=1.01$), the exponents are small and consistent with regular motion.

At higher energies, some trajectories have considerably larger exponents, particularly in the fully anisotropic configuration. The medians remain small, however, suggesting that the instability is localized in particular regions of phase space.

The largest observed exponent does not increase monotonically with energy. The limited number of trajectories and the finite integration time preclude establishing a global dependence on energy.

The relative energy-conservation error across the sweep remained below $1.2\times10^{-8}$.

## Conclusions and Perspectives

Relativistic dynamics introduces coupling between the degrees of freedom of the anisotropic harmonic oscillator even when the potential remains separable. As a result, the individual mode energies cease to be conserved.

The Poincaré sections qualitatively reproduce the structures reported for the two-dimensional system. The three-dimensional extension and the computation of Lyapunov exponents provide numerical evidence for the coexistence of regular and chaotic motion.

The results show that the onset of chaos depends on energy, anisotropy, and initial conditions. Increasing the energy need not lead to a monotonic increase in instability.

## References

<span id="ref-vieira2018"></span>

**[1]** R. S. S. Vieira and T. A. Michtchenko, Relativistic chaos in the anisotropic harmonic oscillator, Chaos, Solitons & Fractals **117**, 276–282 (2018). [DOI: 10.1016/j.chaos.2018.10.027](https://doi.org/10.1016/j.chaos.2018.10.027).

<span id="ref-landau"></span>

**[2]** L. D. Landau and E. M. Lifshitz, *The Classical Theory of Fields*, Course of Theoretical Physics, Vol. 2.

<span id="ref-strogatz"></span>

**[3]** S. H. Strogatz, *Nonlinear Dynamics and Chaos*.
