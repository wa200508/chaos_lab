# Complex random variables

Choose **New model → Complex · Correlated I/Q channels**. Select **I/Q difference** to inspect the joint distribution of the real (I) and imaginary (Q) parts of the reported difference. Select **Real difference** to inspect its scalar law. The blocks are also available under **Complex** in the library.

![Dashboard showing the joint I/Q ellipse and the scalar real-part distribution](../screenshots/complex-channels.png)

## Specify a Gaussian vector

For each complex channel enter one mean pair, with a semicolon between channels. Enter the real covariance matrix in coordinate order **Re₁, Im₁, Re₂, Im₂, …**. Use commas between entries and semicolons between rows. Fractions are supported. The matrix must be symmetric and positive semidefinite. A zero eigenvalue represents exact dependence and a zero-variance coordinate represents a constant.

The single-channel default has zero mean, independent real and imaginary parts with variance ½ each, and total complex variance **E[|Z|²] = 1**. Unequal variances or correlation between I and Q allow improper Gaussians. The full I/Q matrix also holds cross-channel dependence. In the conventional complex notation it determines both the covariance E[(Z−μ)(Z−μ)ᴴ] and the pseudo-covariance E[(Z−μ)(Z−μ)ᵀ].

In the starter, the two in-phase components both have variance 1 and share covariance ¾. Their difference has variance **1 + 1 − 2 × ¾ = ½**. The quadrature difference has variance 2. To remove the in-phase correlation, change both matching ¾ entries in **Correlated pair → Joint I/Q covariance** to zero. The variance of the real difference becomes **2**. An output tap on the vector has a **Display channel** selector. A **Complex channel** block routes an individual channel downstream and preserves its dependence on the other channels.

## Other sources and operations

| Block | Law or operation |
| --- | --- |
| Uniform disk | Uniform in area within radius R. The angle is uniform, and squared magnitude is uniform on [0, R²]. |
| Random phasor | Uniform angle around a circle of radius R. Squared magnitude equals R² at every angle. |
| Make complex | Combine two real signals, including signals with shared sources, as I + iQ. |
| Real part, Imaginary part, Magnitude squared | Project a single complex channel into the ordinary scalar engine. Absolute returns the magnitude. |
| Conjugate | Negate each imaginary component. |
| Add, Subtract, Multiply, Divide | Complex arithmetic, channel by channel. A single channel or a real scalar broadcasts across a vector. |

A Gaussian tap shows the 95% probability region of the selected channel. Perfectly correlated coordinates give a line segment and a deterministic pair gives a point. Other complex taps show approximate joint bin probabilities using deterministic quadrature, with up to three independent real source dimensions per projection. The engine retains the symbolic joint law for larger projections. The plots in the dashboard and Python/Julia exports use the final joint law. Exported scripts also expose the complex channel expressions through `complex_output(node_id)`.
