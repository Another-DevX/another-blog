---
title: 'Kaluza–Klein Theory: Gravitation and Electromagnetism'
description: 'A research note deriving the geometric origin of gauge invariance and the source-free Maxwell equations in classical Kaluza–Klein theory.'
publishDate: '2026-12-10'
tags: ['Physics', 'General Relativity', 'Differential Geometry', 'Electromagnetism']
draft: true
---

**Geometric Unification of Gravitation and Electromagnetism: Kaluza–Klein Theory**

José Luis Manco Velásquez\
Instituto de Física, Universidad de Antioquia, Medellín, Colombia

## Abstract

We study the geometric origin of electromagnetism in classical Kaluza–Klein theory. Starting from a five-dimensional metric with a Killing symmetry, we interpret gauge invariance as a local change of the compact coordinate. Using the Ricci identity and the vacuum Einstein equations, we derive the dynamics of the electromagnetic field tensor, which reproduces the source-free Maxwell equations when the extra dimension has a fixed physical size.

## Introduction

General relativity describes gravitational effects as intrinsic to the geometry of spacetime. Electromagnetism is formulated as a field on that geometry. This difference motivates the search for a description in which both interactions have a geometric origin.

In 1921, Theodor Kaluza proposed extending general relativity to a five-dimensional spacetime and showed that the additional components of the metric tensor could be related to the electromagnetic potential \[[1](#ref-kaluza1921)\]. Oskar Klein subsequently introduced compactification of the fifth dimension \[[2](#ref-klein1926)\].

We ask under what conditions the geometry of a five-dimensional spacetime yields the Maxwell equations in four dimensions.

We construct the Kaluza–Klein metric from a Killing symmetry and study its bundle structure. We then give a geometric interpretation of gauge invariance and derive the electromagnetic field equations from the five-dimensional Einstein equations.

## Five-Dimensional Geometry

<span id="sec-geometry"></span>

Consider a five-dimensional manifold $\mathcal{M}_5$ equipped with a Lorentzian metric $\gamma_{\mu\nu}$ and local coordinates

$$
x^\mu=(x^k,\xi),
\tag{1}
$$

where Greek indices run over all five dimensions and Latin indices run over the four spacetime dimensions. We adopt signature $(-++++)$ and the Einstein summation convention.

We assume that the geometry admits a continuous symmetry associated with the fifth dimension, so the vector field $K=\partial_\xi$ is a Killing field \[[3](#ref-nakahara2003)\] and satisfies

$$
(\mathcal{L}_K\gamma)_{\mu\nu}=0.
\tag{2}
$$

The Lie derivative of the metric tensor is given by

$$
\begin{aligned}
(\mathcal{L}_K\gamma)_{\mu\nu}
    ={}& K^\rho\partial_\rho\gamma_{\mu\nu}
    +\gamma_{\rho\nu}\partial_\mu K^\rho \\
&+\gamma_{\mu\rho}\partial_\nu K^\rho.
\end{aligned}
\tag{3}
$$

In the chosen coordinates $K^\mu=\delta^\mu_4$, so its components are constant and the Killing condition reduces to

<span id="eq-cylinder"></span>

$$
\partial_\xi\gamma_{\mu\nu}=0,
\tag{4}
$$

which is known as Kaluza's cylindrical condition \[[1](#ref-kaluza1921)\].

This condition allows us to describe the five-dimensional geometry by fields that depend only on the four-dimensional coordinates $x^k$.

We assume the fifth direction is spacelike, so $\gamma_{44}>0$, and define $\phi\equiv\sqrt{\gamma_{44}}$.

By symmetry the five-dimensional metric tensor has $5(5+1)/2=15$ independent components and admits the block decomposition

<span id="eq-block-metric"></span>

$$
\gamma_{\mu\nu}=
    \begin{pmatrix}
        h_{jk} & B_j\\
        B_k & \phi^2
    \end{pmatrix}.
\tag{5}
$$

The associated line element is

$$
ds^2=h_{jk}dx^jdx^k
    +2B_jdx^jd\xi+\phi^2d\xi^2.
\tag{6}
$$

Completing the square gives

$$
\begin{aligned}
ds^2={}&
    \left(h_{jk}-\frac{B_jB_k}{\phi^2}\right)
    dx^jdx^k \\
&+\phi^2\left(d\xi+
    \frac{B_j}{\phi^2}dx^j\right)^2.
\end{aligned}
\tag{7}
$$

We then define

$$
\begin{aligned}
g_{jk}&\equiv h_{jk}-\frac{B_jB_k}{\phi^2}, && \qquad \text{(8)} \\
\kappa A_j&\equiv\frac{B_j}{\phi^2}, && \qquad \text{(9)}
\end{aligned}
$$

where $\kappa$ is a coupling constant.

The line element takes the form

<span id="eq-metric"></span>

$$
ds^2=g_{jk}dx^jdx^k
    +\phi^2(d\xi+\kappa A_jdx^j)^2,
\tag{10}
$$

and the five-dimensional metric can be written as follows \[[4](#ref-overduin1997)\].

<span id="eq-kk-metric"></span>

$$
\gamma_{\mu\nu}=
    \begin{pmatrix}
        g_{jk}+\kappa^2\phi^2 A_jA_k
        &\kappa\phi^2 A_j\\
        \kappa\phi^2 A_k&\phi^2
    \end{pmatrix}.
\tag{11}
$$

This parametrization suggests identifying $g_{jk}$ with the gravitational field and $A_j$ with the electromagnetic potential. We justify this identification in the following sections.

## Geometric Interpretation of Gauge Symmetry

<span id="sec-gauge"></span>

Consider a differentiable manifold $\mathcal{M}$. At each point $p\in\mathcal{M}$ we can define a tangent space $T_p\mathcal{M}$. The disjoint union of these spaces is the tangent bundle

$$
T\mathcal{M}=\bigsqcup_{p\in\mathcal{M}}T_p\mathcal{M}.
\tag{12}
$$

This construction can be generalized by assigning to each point of a base manifold $M$ a space $F_p$ called the fiber. The total space $E$ is the union of these fibers,

$$
E=\bigsqcup_{p\in M}F_p,
\tag{13}
$$

and is related to the base manifold by a projection $\pi:E\to M$ that maps each element of a fiber to its base point. Thus

$$
\pi^{-1}(p)=F_p.
\tag{14}
$$

Over a sufficiently small region $U\subset M$, the fibers can be identified with a common model space $F$. The union of fibers over $U$ can then be described as $\pi^{-1}(U)\simeq U\times F$, although the total space need not be a product \[[5](#ref-baez1994), [3](#ref-nakahara2003)\].

Having introduced a fifth dimension to incorporate electromagnetism into the geometry, we seek to retain a four-dimensional physical description. The cylindrical condition guarantees that the fields depend only on $x^k$, while leaving open why the extra dimension is absent from direct observation. Following Klein's hypothesis, we assume that the extra dimension is compact and has a very small physical extent \[[2](#ref-klein1926), [4](#ref-overduin1997)\]. We impose the periodic identification

<span id="eq-periodicity"></span>

$$
\xi\sim\xi+2\pi R,
\tag{15}
$$

where $R>0$ sets the coordinate period. Identifying the endpoints of an interval of length $2\pi R$ gives a circle $S^1$, as shown in Fig. [1](#fig-compactification). Its physical circumference according to [(10)](#eq-metric) is $2\pi R\phi(x^k)$, since $dx^k=0$ along the fiber.

<span id="fig-compactification"></span>

<!-- Source artwork: TikZ figure 1 in the LaTeX source -->

**Figure 1.** Compactification of the fifth coordinate. Identifying the endpoints of the interval gives a circle. Diagram by the author.

To recover four-dimensional spacetime, we consider the projection

$$
\pi:\mathcal{M}_5\longrightarrow\mathcal{M}_4,
    \qquad (x^k,\xi)\longmapsto x^k.
\tag{16}
$$

At a fixed point $p\in\mathcal{M}_4$, the four coordinates $x^k$ remain constant and the periodic coordinate $\xi$ traces a circle. Thus

$$
\pi^{-1}(p)\simeq S^1.
\tag{17}
$$

The extra dimension is thereby incorporated as a circular fiber over each point in spacetime, while retaining the four-dimensional description (Fig. [2](#fig-fiber-bundle)).

The points of a fiber can be represented by $z=e^{i\xi/R}$. The group

$$
U(1)=\{e^{i\alpha}:\alpha\in\mathbb{R}\}
\tag{18}
$$

acts on the fiber by rotations $z\mapsto e^{i\alpha}z$. Each rotation shifts the coordinate $\xi$ by $R\alpha$. A unique element of $U(1)$ takes any point on a fiber to any other. If these rotations define a smooth group action on all fibers, the manifold $\mathcal{M}_5$ is a principal $U(1)$ bundle over $\mathcal{M}_4$ \[[3](#ref-nakahara2003)\].

<span id="fig-fiber-bundle"></span>

<!-- Source artwork: TikZ figure 2 in the LaTeX source -->

**Figure 2.** Circular fibers over different points of $\mathcal{M}_4$. Rotations allow the origin of the extra coordinate to be changed locally while the base point stays fixed. Diagram by the author.

We can choose the origin of the angular coordinate independently on each fiber. A rotation whose angle depends on position $x^k$ induces the coordinate change

<span id="eq-fiber-rotation"></span>

$$
\begin{aligned}
x'^k&=x^k, && \qquad \text{(19)} \\
\xi'&=\xi-\kappa\chi(x^k), && \qquad \text{(20)}
\end{aligned}
$$

where $\chi$ is a smooth function and we have parametrized the angle by $R\alpha=-\kappa\chi$.

Substituting $d\xi=d\xi'+\kappa\partial_j\chi\,dx^j$ into the line element [(10)](#eq-metric) gives

$$
\begin{aligned}
ds^2={}&g_{jk}dx^jdx^k \\
&+\phi^2\left[d\xi'+\kappa
    (A_j+\partial_j\chi)dx^j\right]^2.
\end{aligned}
\tag{21}
$$

The metric retains its form if we set

<span id="eq-gauge-transform"></span>

$$
A'_j=A_j+\partial_j\chi,
\tag{22}
$$

which is precisely the gauge transformation of the electromagnetic potential \[[6](#ref-landau1975), [4](#ref-overduin1997)\]. The antisymmetric tensor

<span id="eq-electromagnetic-tensor"></span>

$$
F_{jk}=\partial_j A_k-\partial_k A_j,
\tag{23}
$$

remains invariant because partial derivatives commute,

$$
F'_{jk}=F_{jk}+(\partial_j\partial_k
    -\partial_k\partial_j)\chi=F_{jk}.
\tag{24}
$$

The definition of $F_{jk}$ and commutativity of partial derivatives also give

<span id="eq-maxwell-hom"></span>

$$
\partial_j F_{kl}+\partial_k F_{lj}+\partial_l F_{jk}=0,
\tag{25}
$$

which corresponds to the two homogeneous Maxwell equations. Gauge symmetry thus arises from the freedom to choose the fifth coordinate locally. It remains to determine the dynamics of the field.

## Maxwell Equations

<span id="sec-action"></span>

Consider the five-dimensional Einstein–Hilbert action in units with $c=1$,

$$
S_5=\frac{1}{16\pi G_5}\int d^5x
    \sqrt{-\det\gamma}\,\mathcal R_5,
\tag{26}
$$

where $G_5$ is the five-dimensional gravitational constant. Varying with respect to the metric in the absence of matter gives the Einstein equations \[[6](#ref-landau1975)\],

$$
\mathcal R_{\mu\nu}-\tfrac12\gamma_{\mu\nu}\mathcal R_5=0.
\tag{27}
$$

Contraction with $\gamma^{\mu\nu}$ implies $\mathcal R_5=0$ and hence

<span id="eq-vacuum5"></span>

$$
\mathcal R_{\mu\nu}=0.
\tag{28}
$$

Recall that $K=\partial_\xi$ is a Killing field. In what follows, $\nabla_\mu$ and $\nabla_j$ denote the covariant derivatives associated with the five- and four-dimensional metrics, respectively. Derivatives of $K$ are always five-dimensional, even when we select components with Latin indices. The Killing equation can be written as \[[3](#ref-nakahara2003)\]

$$
\nabla_\mu K_\nu+\nabla_\nu K_\mu=0.
\tag{29}
$$

Its contraction implies $\nabla_\mu K^\mu=0$. The Ricci identity for the commutator of covariant derivatives gives \[[7](#ref-tongGR)\]

$$
\begin{aligned}
[\nabla_\mu,\nabla_\nu]K^\mu
    &=\mathcal R_{\sigma\nu}K^\sigma, \\
\nabla_\mu\nabla_\nu K^\mu
    &=\mathcal R_{\sigma\nu}K^\sigma.
\end{aligned}
\tag{30}
$$

Using the Killing equation again and the compatibility of the covariant derivative with the metric, we obtain

<span id="eq-killing-vacuum"></span>

$$
\nabla_\mu\nabla^\mu K^\nu
    =-\mathcal R^\nu{}_{\sigma}K^\sigma=0,
\tag{31}
$$

where the last equality follows from [(28)](#eq-vacuum5).

The Killing equation implies that the tensor $\nabla^\mu K^\nu$ is antisymmetric. Its divergence follows from the identity for the divergence of an antisymmetric tensor \[[6](#ref-landau1975), sec. 86\],

<span id="eq-killing-divergence"></span>

$$
\nabla_\mu\nabla^\mu K^\nu
    =\frac{\partial_\mu(\sqrt{-\det\gamma}\,
    \nabla^\mu K^\nu)}{\sqrt{-\det\gamma}}.
\tag{32}
$$

By [(31)](#eq-killing-vacuum), the numerator vanishes. We select the component $\nu=k$ to study the dynamics on four-dimensional spacetime and separate the contribution from the fifth coordinate,

$$
\begin{aligned}
0={}&\partial_j(\sqrt{-\det\gamma}\,\nabla^j K^k) \\
&+\partial_\xi(\sqrt{-\det\gamma}\,\nabla^4 K^k).
\end{aligned}
$$

The last term vanishes by the cylindrical condition because the metric and the components of $K$ are independent of $\xi$. Raising the indices of $\nabla_\alpha K_\beta$ with the five-dimensional metric gives

<span id="eq-projected-killing"></span>

$$
\partial_j\big(\sqrt{-\det\gamma}\,
    \gamma^{j\alpha}\gamma^{k\beta}\nabla_\alpha K_\beta\big)=0.
\tag{33}
$$

To evaluate this expression we use the inverse and determinant of the metric [(11)](#eq-kk-metric), obtained by block matrix algebra \[[4](#ref-overduin1997)\].

$$
\gamma^{\mu\nu}=\begin{pmatrix}
        g^{jk}&-\kappa A^j\\
        -\kappa A^k&\phi^{-2}+\kappa^2 A_lA^l
    \end{pmatrix},
\tag{34}
$$

$$
\det\gamma=\phi^2\det g,
\tag{35}
$$

To compute $\nabla_\alpha K_\beta$, recall that the covariant derivative of a covector is given by \[[6](#ref-landau1975), sec. 85\]

$$
\nabla_\alpha K_\beta=\partial_\alpha K_\beta
    -\Gamma^\rho_{\alpha\beta}K_\rho.
$$

Subtracting the expression with the indices interchanged cancels the Christoffel terms, since $\Gamma^\rho_{\alpha\beta}=\Gamma^\rho_{\beta\alpha}$. The Killing equation also gives $\nabla_\beta K_\alpha=-\nabla_\alpha K_\beta$. Therefore

<span id="eq-killing-antisym"></span>

$$
\begin{aligned}
2\nabla_\alpha K_\beta
    &=\nabla_\alpha K_\beta-\nabla_\beta K_\alpha \\
&=\partial_\alpha K_\beta-\partial_\beta K_\alpha.
\end{aligned}
\tag{36}
$$

Since $K^\mu=\delta^\mu_4$, lowering the index gives $K_\mu=\gamma_{\mu4}$, that is, $K_j=\kappa\phi^2 A_j$ and $K_4=\phi^2$. Substituting into [(36)](#eq-killing-antisym) and using $\partial_\xi K_\mu=0$ yields

$$
\begin{aligned}
2\nabla_l K_4 &=\partial_l\phi^2, \\
2\nabla_l K_m
    &=\kappa\phi^2(\partial_l A_m-\partial_m A_l) \\
&\quad+\kappa(A_m\partial_l\phi^2
    -A_l\partial_m\phi^2).
\end{aligned}
$$

The first term in the second expression contains the Faraday tensor $F_{lm}$, defined in [(23)](#eq-electromagnetic-tensor). Raising the indices with the inverse metric gives

$$
\begin{aligned}
\nabla^j K^k=g^{jl}g^{km}\big(&\nabla_l K_m
    -\kappa A_m\nabla_l K_4 \\
&+\kappa A_l\nabla_m K_4\big).
\end{aligned}
$$

The last two terms cancel the contributions proportional to derivatives of $\phi^2$. Thus

<span id="eq-faraday-projection"></span>

$$
\gamma^{j\alpha}\gamma^{k\beta}\nabla_\alpha K_\beta
    =\frac{\kappa\phi^2}{2}F^{jk},
\tag{37}
$$

where $F^{jk}=g^{jl}g^{km}F_{lm}$. Substituting into [(33)](#eq-projected-killing), using $\sqrt{-\det\gamma}=\phi\sqrt{-\det g}$, and dividing by the nonzero constant $\kappa/2$ gives

<span id="eq-maxwell-density"></span>

$$
\partial_j\big(\sqrt{-\det g}\,\phi^3 F^{jk}\big)=0.
\tag{38}
$$

The tensor $\phi^3 F^{jk}$ is also antisymmetric. Dividing by $\sqrt{-\det g}$ and applying the same divergence identity as in [(32)](#eq-killing-divergence), now for the four-dimensional metric $g_{jk}$, we obtain

<span id="eq-kk-maxwell"></span>

$$
\nabla_j(\phi^3 F^{jk})=0.
\tag{39}
$$

Expanding the derivative by the product rule and using the fact that $\phi$ is a scalar gives

$$
0=\phi^3\nabla_j F^{jk}
    +3\phi^2 F^{jk}\partial_j\phi.
$$

Dividing by $\phi^3$ yields

$$
\nabla_j F^{jk}=-\frac{3}{\phi}F^{jk}\partial_j\phi.
\tag{40}
$$

This equation shows how variations in $\phi$ modify the electromagnetic dynamics. Recall that the physical circumference of the fifth dimension is $\ell=2\pi R\phi$. To study the case in which this dimension has a fixed size throughout spacetime, we adopt the additional assumption $\phi=\phi_0>0$ used in the original Kaluza–Klein formulation \[[4](#ref-overduin1997)\]. Under this condition the coupling to variations of the scalar field vanishes, and we recover the source-free inhomogeneous Maxwell equations

<span id="eq-maxwell-vacuum"></span>

$$
\boxed{\nabla_j F^{jk}=0.}
\tag{41}
$$

Together with [(25)](#eq-maxwell-hom), this result completes the vacuum Maxwell system.

## Conclusions

Introducing a compact spatial dimension allows us to interpret gauge invariance as freedom in the choice of coordinates. The dynamics of the electromagnetic field tensor follows from the five-dimensional Einstein equations and the Killing symmetry. When the extra dimension has a fixed physical size, the resulting equations coincide with the vacuum Maxwell equations.

A fixed physical size is a separate assumption from compactification. In the full five-dimensional theory, the scalar field equation requires, for constant $\phi$, that $F_{jk}F^{jk}=0$ \[[4](#ref-overduin1997)\]. The recovery of the Maxwell equations therefore does not imply a general equivalence between the two theories. A possible continuation of this work is to study the dynamics of the scalar field and electromagnetic sources.

## References

<span id="ref-kaluza1921"></span>

**[1]** T. Kaluza, Zum Unitätsproblem der Physik, Sitzungsberichte der Preussischen Akademie der Wissenschaften, 966–972 (1921).

<span id="ref-klein1926"></span>

**[2]** O. Klein, Quantentheorie und fünfdimensionale Relativitätstheorie, Z. Phys. **37**, 895–906 (1926).

<span id="ref-nakahara2003"></span>

**[3]** M. Nakahara, *Geometry, Topology and Physics*, 2nd ed. (Institute of Physics Publishing, 2003), chs. 7 and 9.

<span id="ref-overduin1997"></span>

**[4]** J. M. Overduin and P. S. Wesson, Kaluza-Klein Gravity, Phys. Rep. **283**, 303–378 (1997), [arXiv:gr-qc/9805018](https://arxiv.org/abs/gr-qc/9805018).

<span id="ref-baez1994"></span>

**[5]** J. C. Baez and J. P. Muniain, *Gauge Fields, Knots and Gravity* (World Scientific, 1994), Part II, ch. 2.

<span id="ref-landau1975"></span>

**[6]** L. D. Landau and E. M. Lifshitz, *The Classical Theory of Fields*, 4th ed. (Pergamon Press, 1975), secs. 85, 86 and 93–95.

<span id="ref-tongGR"></span>

**[7]** D. Tong, *General Relativity*, course notes, University of Cambridge, secs. 3.3 and 4.3.3, [The Einstein Equations](https://www.damtp.cam.ac.uk/user/tong/gr/grhtml/S4.html).
