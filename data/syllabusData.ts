
// --- COMPREHENSIVE SYLLABUS DATABASE (NCERT & NTA ALIGNED) ---
// Covers: NEET (11-12), JEE (11-12), Foundation (6-10)

export const SYLLABUS_DB = {
    'NEET': {
        'Physics': {
            'Class 11': [
                'Physical World and Measurement', 'Kinematics (Motion in Straight Line, Plane)', 
                'Laws of Motion (Newton\'s Laws, Friction)', 'Work, Energy and Power', 
                'Motion of System of Particles and Rigid Body (Rotational)', 'Gravitation', 
                'Properties of Bulk Matter (Solids, Fluids)', 'Thermodynamics', 
                'Behavior of Perfect Gas and Kinetic Theory', 'Oscillations and Waves'
            ],
            'Class 12': [
                'Electrostatics (Charges, Fields, Potential, Capacitance)', 'Current Electricity', 
                'Magnetic Effects of Current and Magnetism', 'Electromagnetic Induction and AC', 
                'Electromagnetic Waves', 'Optics (Ray and Wave Optics)', 
                'Dual Nature of Matter and Radiation', 'Atoms and Nuclei', 
                'Electronic Devices (Semiconductors)'
            ]
        },
        'Chemistry': {
            'Class 11': [
                'Some Basic Concepts of Chemistry', 'Structure of Atom', 
                'Classification of Elements and Periodicity', 'Chemical Bonding and Molecular Structure', 
                'States of Matter: Gases and Liquids', 'Thermodynamics', 'Equilibrium', 
                'Redox Reactions', 'Hydrogen', 's-Block Element', 'Some p-Block Elements', 
                'Organic Chemistry: Basic Principles & Techniques', 'Hydrocarbons', 'Environmental Chemistry'
            ],
            'Class 12': [
                'Solid State', 'Solutions', 'Electrochemistry', 'Chemical Kinetics', 'Surface Chemistry', 
                'General Principles of Isolation of Elements', 'p-Block Elements', 'd and f Block Elements', 
                'Coordination Compounds', 'Haloalkanes and Haloarenes', 'Alcohols, Phenols and Ethers', 
                'Aldehydes, Ketones and Carboxylic Acids', 'Amines', 'Biomolecules', 'Polymers', 
                'Chemistry in Everyday Life'
            ]
        },
        'Biology': {
            'Class 11': [
                'Diversity in Living World', 'Structural Organisation in Animals and Plants', 
                'Cell Structure and Function', 'Plant Physiology (Transport, Mineral Nutrition, Photosynthesis)', 
                'Human Physiology (Digestion, Breathing, Fluids, Excretion, Locomotion, Control)'
            ],
            'Class 12': [
                'Reproduction (Organisms, Plants, Human, Health)', 'Genetics and Evolution', 
                'Biology and Human Welfare (Disease, Strategies, Microbes)', 
                'Biotechnology and Its Applications', 'Ecology and Environment'
            ]
        }
    },
    'JEE': {
        'Physics': {
            'Class 11': [
                'Units and Dimensions', 'Kinematics', 'Laws of Motion', 'Work, Energy and Power',
                'Rotational Motion', 'Gravitation', 'Solids and Fluids', 'Thermal Properties of Matter',
                'Thermodynamics', 'Kinetic Theory of Gases', 'Oscillations and Waves'
            ],
            'Class 12': [
                'Electrostatics', 'Current Electricity', 'Magnetic Effects of Current', 
                'Magnetism and Matter', 'Electromagnetic Induction', 'Alternating Current', 
                'EM Waves', 'Ray Optics', 'Wave Optics', 'Dual Nature of Matter', 
                'Atoms and Nuclei', 'Electronic Devices', 'Communication Systems'
            ]
        },
        'Chemistry': {
            'Physical': [
                'Mole Concept', 'Atomic Structure', 'Gaseous State', 'Thermodynamics', 
                'Chemical Equilibrium', 'Ionic Equilibrium', 'Solid State', 'Solutions', 
                'Electrochemistry', 'Chemical Kinetics', 'Surface Chemistry'
            ],
            'Inorganic': [
                'Periodic Table', 'Chemical Bonding', 'Hydrogen', 's-Block', 'p-Block', 
                'd and f Block', 'Coordination Compounds', 'Metallurgy', 'Qualitative Analysis'
            ],
            'Organic': [
                'GOC & Isomerism', 'Hydrocarbons', 'Haloalkanes & Haloarenes', 
                'Alcohols, Phenols, Ethers', 'Aldehydes & Ketones', 'Carboxylic Acids & Derivatives', 
                'Amines', 'Biomolecules', 'Polymers', 'Chemistry in Everyday Life'
            ]
        },
        'Mathematics': {
            'Algebra': [
                'Sets, Relations and Functions', 'Complex Numbers', 'Quadratic Equations', 
                'Matrices and Determinants', 'Permutations and Combinations', 'Mathematical Induction', 
                'Binomial Theorem', 'Sequence and Series'
            ],
            'Calculus': [
                'Limits, Continuity and Differentiability', 'Applications of Derivatives', 
                'Integrals (Indefinite & Definite)', 'Differential Equations'
            ],
            'Coordinate Geometry': [
                'Straight Lines', 'Circles', 'Conic Sections (Parabola, Ellipse, Hyperbola)'
            ],
            'Vectors & 3D': ['Vectors', 'Three Dimensional Geometry'],
            'Others': ['Statistics and Probability', 'Trigonometry', 'Mathematical Reasoning']
        }
    },
    'Foundation': {
        'Class 6': {
            'Science': ['Food: Where Does it Come From?', 'Components of Food', 'Fibre to Fabric', 'Sorting Materials into Groups', 'Separation of Substances', 'Changes Around Us', 'Getting to Know Plants', 'Body Movements', 'The Living Organisms', 'Motion and Measurement of Distances', 'Light, Shadows and Reflections', 'Electricity and Circuits', 'Fun with Magnets', 'Water', 'Air Around Us'],
            'Mathematics': ['Knowing Our Numbers', 'Whole Numbers', 'Playing with Numbers', 'Basic Geometrical Ideas', 'Understanding Elementary Shapes', 'Integers', 'Fractions', 'Decimals', 'Data Handling', 'Mensuration', 'Algebra', 'Ratio and Proportion', 'Symmetry', 'Practical Geometry']
        },
        'Class 7': {
            'Science': ['Nutrition in Plants', 'Nutrition in Animals', 'Fibre to Fabric', 'Heat', 'Acids, Bases and Salts', 'Physical and Chemical Changes', 'Weather, Climate and Adaptations', 'Winds, Storms and Cyclones', 'Soil', 'Respiration in Organisms', 'Transportation in Animals and Plants', 'Reproduction in Plants', 'Motion and Time', 'Electric Current and its Effects', 'Light', 'Water: A Precious Resource', 'Forests: Our Lifeline', 'Wastewater Story'],
            'Mathematics': ['Integers', 'Fractions and Decimals', 'Data Handling', 'Simple Equations', 'Lines and Angles', 'The Triangle and its Properties', 'Congruence of Triangles', 'Comparing Quantities', 'Rational Numbers', 'Practical Geometry', 'Perimeter and Area', 'Algebraic Expressions', 'Exponents and Powers', 'Symmetry', 'Visualising Solid Shapes']
        },
        'Class 8': {
            'Science': ['Crop Production and Management', 'Microorganisms: Friend and Foe', 'Synthetic Fibres and Plastics', 'Materials: Metals and Non-Metals', 'Coal and Petroleum', 'Combustion and Flame', 'Conservation of Plants and Animals', 'Cell - Structure and Functions', 'Reproduction in Animals', 'Reaching the Age of Adolescence', 'Force and Pressure', 'Friction', 'Sound', 'Chemical Effects of Electric Current', 'Some Natural Phenomena', 'Light', 'Stars and The Solar System', 'Pollution of Air and Water'],
            'Mathematics': ['Rational Numbers', 'Linear Equations in One Variable', 'Understanding Quadrilaterals', 'Practical Geometry', 'Data Handling', 'Squares and Square Roots', 'Cubes and Cube Roots', 'Comparing Quantities', 'Algebraic Expressions and Identities', 'Visualising Solid Shapes', 'Mensuration', 'Exponents and Powers', 'Direct and Inverse Proportions', 'Factorisation', 'Introduction to Graphs', 'Playing with Numbers']
        },
        'Class 9': {
            'Physics': ['Motion', 'Force and Laws of Motion', 'Gravitation', 'Work and Energy', 'Sound'],
            'Chemistry': ['Matter in Our Surroundings', 'Is Matter Around Us Pure', 'Atoms and Molecules', 'Structure of the Atom'],
            'Biology': ['The Fundamental Unit of Life', 'Tissues', 'Diversity in Living Organisms', 'Why Do We Fall Ill', 'Natural Resources', 'Improvement in Food Resources'],
            'Mathematics': ['Number Systems', 'Polynomials', 'Coordinate Geometry', 'Linear Equations in Two Variables', 'Introduction to Euclid\'s Geometry', 'Lines and Angles', 'Triangles', 'Quadrilaterals', 'Areas of Parallelograms and Triangles', 'Circles', 'Constructions', 'Heron\'s Formula', 'Surface Areas and Volumes', 'Statistics', 'Probability']
        },
        'Class 10': {
            'Physics': ['Light - Reflection and Refraction', 'The Human Eye and the Colourful World', 'Electricity', 'Magnetic Effects of Electric Current', 'Sources of Energy'],
            'Chemistry': ['Chemical Reactions and Equations', 'Acids, Bases and Salts', 'Metals and Non-Metals', 'Carbon and its Compounds', 'Periodic Classification of Elements'],
            'Biology': ['Life Processes', 'Control and Coordination', 'How do Organisms Reproduce?', 'Heredity and Evolution', 'Our Environment', 'Management of Natural Resources'],
            'Mathematics': ['Real Numbers', 'Polynomials', 'Pair of Linear Equations in Two Variables', 'Quadratic Equations', 'Arithmetic Progressions', 'Triangles', 'Coordinate Geometry', 'Introduction to Trigonometry', 'Some Applications of Trigonometry', 'Circles', 'Constructions', 'Areas Related to Circles', 'Surface Areas and Volumes', 'Statistics', 'Probability']
        }
    }
};
