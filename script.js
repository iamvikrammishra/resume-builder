// Entry counters
let educationCounter = 1;
let experienceCounter = 1;
let projectCounter = 1;

// Cropper instance
let cropper = null;
let profilePicData = null;

// Debounce function for performance optimization
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Load saved data from localStorage
    loadSavedData();
    
    // Add Education button
    document.getElementById('addEducation').addEventListener('click', addEducationEntry);
    
    // Add Experience button
    document.getElementById('addExperience').addEventListener('click', addExperienceEntry);
    
    // Add Project button
    document.getElementById('addProject').addEventListener('click', addProjectEntry);
    
    // Preview button
    document.getElementById('previewBtn').addEventListener('click', () => {
        updatePreview();
        if (window.innerWidth <= 1024) {
            document.getElementById('previewSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
    
    // Download PDF button
    document.getElementById('downloadBtn').addEventListener('click', downloadPDF);
    
    // Clear all data button
    document.getElementById('clearBtn').addEventListener('click', clearAllData);
    
    // Close preview button (for mobile)
    document.getElementById('closePreview').addEventListener('click', closePreview);
    
    // Set up live preview listeners
    setupLivePreview();
    
    // Profile picture handlers (after live preview setup)
    setupProfilePictureHandlers();
    
    // Initial preview update
    updatePreview();
});

// Setup profile picture handlers
function setupProfilePictureHandlers() {
    const profilePicInput = document.getElementById('profilePicInput');
    const uploadBtn = document.getElementById('uploadProfilePicBtn');
    const removeBtn = document.getElementById('removeProfilePicBtn');
    const cropperModal = document.getElementById('cropperModal');
    const closeCropperModal = document.getElementById('closeCropperModal');
    const cancelCropBtn = document.getElementById('cancelCropBtn');
    const applyCropBtn = document.getElementById('applyCropBtn');
    const imageToCrop = document.getElementById('imageToCrop');
    
    // Upload button click
    uploadBtn.addEventListener('click', () => {
        profilePicInput.click();
    });
    
    // File input change
    profilePicInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                alert('Please select a valid image file.');
                profilePicInput.value = '';
                return;
            }
            
            // Check file size (max 10MB)
            if (file.size > 10 * 1024 * 1024) {
                alert('Image size should be less than 10MB. Please choose a smaller image.');
                profilePicInput.value = '';
                return;
            }
            
            const reader = new FileReader();
            reader.onload = (event) => {
                // Destroy existing cropper if any
                if (cropper) {
                    cropper.destroy();
                    cropper = null;
                }
                
                // Set image source
                imageToCrop.src = event.target.result;
                
                // Show modal
                cropperModal.style.display = 'block';
                cropperModal.classList.remove('hidden');
                
                // Initialize cropper after image loads
                imageToCrop.onload = () => {
                    setTimeout(() => {
                        if (cropper) {
                            cropper.destroy();
                        }
                        cropper = new Cropper(imageToCrop, {
                            aspectRatio: 1,
                            viewMode: 1,
                            dragMode: 'move',
                            autoCropArea: 0.8,
                            restore: false,
                            guides: true,
                            center: true,
                            highlight: false,
                            cropBoxMovable: true,
                            cropBoxResizable: true,
                            toggleDragModeOnDblclick: false,
                            ready: function() {
                                console.log('Cropper initialized successfully');
                            }
                        });
                    }, 200);
                };
            };
            reader.onerror = () => {
                alert('Error reading the image file. Please try again.');
                profilePicInput.value = '';
            };
            reader.readAsDataURL(file);
        } else {
            profilePicInput.value = '';
        }
    });
    
    // Close cropper modal
    const closeModal = () => {
        cropperModal.style.display = 'none';
        cropperModal.classList.add('hidden');
        if (cropper) {
            cropper.destroy();
            cropper = null;
        }
        profilePicInput.value = '';
        imageToCrop.src = '';
    };
    
    closeCropperModal.addEventListener('click', closeModal);
    cancelCropBtn.addEventListener('click', closeModal);
    
    // Close modal when clicking outside
    cropperModal.addEventListener('click', (e) => {
        if (e.target === cropperModal) {
            closeModal();
        }
    });
    
    // Apply crop
    applyCropBtn.addEventListener('click', () => {
        if (!cropper) {
            alert('Please wait for the image to load.');
            return;
        }
        
        try {
            const canvas = cropper.getCroppedCanvas({
                width: 400,
                height: 400,
                imageSmoothingEnabled: true,
                imageSmoothingQuality: 'high',
            });
            
            if (!canvas) {
                alert('Error cropping image. Please try again.');
                return;
            }
            
            // Convert canvas to blob
            canvas.toBlob((blob) => {
                if (!blob) {
                    alert('Error processing image. Please try again.');
                    return;
                }
                
                const reader = new FileReader();
                reader.onload = (event) => {
                    profilePicData = event.target.result;
                    console.log('Profile picture cropped and saved');
                    updateProfilePicDisplay();
                    saveFormData();
                    // Force preview update
                    setTimeout(() => {
                        updatePreview();
                    }, 100);
                    closeModal();
                };
                reader.onerror = () => {
                    alert('Error reading cropped image. Please try again.');
                };
                reader.readAsDataURL(blob);
            }, 'image/jpeg', 0.9);
        } catch (error) {
            console.error('Error applying crop:', error);
            alert('Error cropping image. Please try again.');
        }
    });
    
    // Remove profile picture
    removeBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to remove the profile picture?')) {
            profilePicData = null;
            updateProfilePicDisplay();
            saveFormData();
            updatePreview();
        }
    });
}

// Update profile picture display
function updateProfilePicDisplay() {
    const profilePicDisplay = document.getElementById('profilePicDisplay');
    const profilePicPlaceholder = document.getElementById('profilePicPlaceholder');
    const removeBtn = document.getElementById('removeProfilePicBtn');
    
    if (profilePicData) {
        profilePicDisplay.src = profilePicData;
        profilePicDisplay.classList.remove('hidden');
        profilePicPlaceholder.classList.add('hidden');
        removeBtn.classList.remove('hidden');
        console.log('Profile picture updated successfully');
    } else {
        profilePicDisplay.src = '';
        profilePicDisplay.classList.add('hidden');
        profilePicPlaceholder.classList.remove('hidden');
        removeBtn.classList.add('hidden');
    }
}

// Setup live preview event listeners
function setupLivePreview() {
    // Personal details with auto-save
    document.getElementById('fullName').addEventListener('input', debounce(() => {
        updatePreview();
        saveFormData();
    }, 300));
    document.getElementById('email').addEventListener('input', debounce(() => {
        updatePreview();
        saveFormData();
    }, 300));
    document.getElementById('phone').addEventListener('input', debounce(() => {
        updatePreview();
        saveFormData();
    }, 300));
    document.getElementById('linkedin').addEventListener('input', debounce(() => {
        updatePreview();
        saveFormData();
    }, 300));
    
    // Technical Skills
    ['languages', 'technologies', 'libraries', 'csFundamentals'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', debounce(() => {
                updatePreview();
                saveFormData();
            }, 300));
        }
    });
    
    // Achievements and Coding Profiles
    document.getElementById('achievements').addEventListener('input', debounce(() => {
        updatePreview();
        saveFormData();
    }, 300));
    document.getElementById('codingProfiles').addEventListener('input', debounce(() => {
        updatePreview();
        saveFormData();
    }, 300));
    
    // Set up listeners for existing entries
    attachEntryListeners();
}

// Attach listeners to education, experience, and project entries
function attachEntryListeners() {
    // Education entries
    document.querySelectorAll('.education-entry input').forEach(input => {
        if (!input.hasAttribute('data-live-preview')) {
            input.setAttribute('data-live-preview', 'true');
            input.addEventListener('input', debounce(() => {
                updatePreview();
                saveFormData();
            }, 300));
        }
    });
    
    // Experience entries
    document.querySelectorAll('.experience-entry input, .experience-entry textarea').forEach(input => {
        if (!input.hasAttribute('data-live-preview')) {
            input.setAttribute('data-live-preview', 'true');
            input.addEventListener('input', debounce(() => {
                updatePreview();
                saveFormData();
            }, 300));
        }
    });
    
    // Project entries
    document.querySelectorAll('.project-entry input, .project-entry textarea').forEach(input => {
        if (!input.hasAttribute('data-live-preview')) {
            input.setAttribute('data-live-preview', 'true');
            input.addEventListener('input', debounce(() => {
                updatePreview();
                saveFormData();
            }, 300));
        }
    });
}

// Helper function to create education entry element
function createEducationEntry() {
    const newEntry = document.createElement('div');
    newEntry.className = 'education-entry bg-gray-50 p-5 rounded-lg mb-4 border border-gray-200';
    newEntry.innerHTML = `
        <div class="grid grid-cols-1 gap-4 mb-4">
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Institution *</label>
                <input type="text" name="institution" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Degree / Class *</label>
                <input type="text" name="degree" placeholder="e.g., Bachelor of Technology in AI/ML (GPA: 6.00/10.00)" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Duration *</label>
                <input type="text" name="year" placeholder="e.g., Oct 2021 - June 2025" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Location *</label>
                <input type="text" name="location" placeholder="e.g., Gr. Noida, UP" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
        </div>
        <div class="flex flex-col mt-4">
            <label class="font-semibold mb-2 text-sm text-gray-700">&nbsp;</label>
            <button type="button" class="px-5 py-2.5 bg-red-500 text-white rounded-lg text-sm font-semibold cursor-pointer transition-all duration-300 hover:bg-red-600 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-300 w-full" onclick="removeEducation(this)">Remove</button>
        </div>
    `;
    return newEntry;
}

// Helper function to create experience entry element
function createExperienceEntry() {
    const newEntry = document.createElement('div');
    newEntry.className = 'experience-entry bg-gray-50 p-5 rounded-lg mb-4 border border-gray-200';
    newEntry.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Company Name *</label>
                <input type="text" name="company" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Job Role *</label>
                <input type="text" name="role" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Duration *</label>
                <input type="text" name="duration" placeholder="e.g., March 2024 - May 2024" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Location *</label>
                <input type="text" name="location" placeholder="e.g., Delhi, India" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
        </div>
        <div class="grid grid-cols-1 gap-4 mb-4">
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Responsibilities (one per line) *</label>
                <textarea name="responsibilities" rows="4" placeholder="Enter each responsibility on a new line" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 resize-y"></textarea>
                <small class="text-xs text-gray-500 mt-1">Each line will become a bullet point</small>
            </div>
        </div>
        <div class="flex flex-col">
            <label class="font-semibold mb-2 text-sm text-gray-700">&nbsp;</label>
            <button type="button" class="px-5 py-2.5 bg-red-500 text-white rounded-lg text-sm font-semibold cursor-pointer transition-all duration-300 hover:bg-red-600 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-300 w-full" onclick="removeExperience(this)">Remove</button>
        </div>
    `;
    return newEntry;
}

// Helper function to create project entry element
function createProjectEntry() {
    const newEntry = document.createElement('div');
    newEntry.className = 'project-entry bg-gray-50 p-5 rounded-lg mb-4 border border-gray-200';
    newEntry.innerHTML = `
        <div class="grid grid-cols-1 gap-4 mb-4">
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Project Name *</label>
                <input type="text" name="projectName" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Technologies Used (comma-separated) *</label>
                <input type="text" name="projectTech" placeholder="e.g., HTML, CSS, JavaScript, React" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100">
            </div>
            <div class="flex flex-col">
                <label class="font-semibold mb-2 text-sm text-gray-700">Project Details (one per line) *</label>
                <textarea name="projectDetails" rows="4" placeholder="Enter each detail on a new line" required class="px-3 py-3 border-2 border-gray-200 rounded-lg text-base font-sans transition-all duration-300 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 resize-y"></textarea>
                <small class="text-xs text-gray-500 mt-1">Each line will become a bullet point</small>
            </div>
        </div>
        <div class="flex flex-col">
            <label class="font-semibold mb-2 text-sm text-gray-700">&nbsp;</label>
            <button type="button" class="px-5 py-2.5 bg-red-500 text-white rounded-lg text-sm font-semibold cursor-pointer transition-all duration-300 hover:bg-red-600 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-300 w-full" onclick="removeProject(this)">Remove</button>
        </div>
    `;
    return newEntry;
}

// Add Education Entry
function addEducationEntry() {
    const container = document.getElementById('educationContainer');
    const newEntry = createEducationEntry();
    container.appendChild(newEntry);
    educationCounter++;
    attachEntryListeners();
    updatePreview();
    saveFormData();
}

// Remove Education Entry
function removeEducation(button) {
    const container = document.getElementById('educationContainer');
    if (container.children.length > 1) {
        button.closest('.education-entry').remove();
        updatePreview();
        saveFormData();
    } else {
        alert('You must have at least one education entry.');
    }
}

// Add Experience Entry
function addExperienceEntry() {
    const container = document.getElementById('experienceContainer');
    const newEntry = createExperienceEntry();
    container.appendChild(newEntry);
    experienceCounter++;
    attachEntryListeners();
    updatePreview();
    saveFormData();
}

// Remove Experience Entry
function removeExperience(button) {
    const container = document.getElementById('experienceContainer');
    if (container.children.length > 1) {
        button.closest('.experience-entry').remove();
        updatePreview();
        saveFormData();
    } else {
        alert('You must have at least one experience entry.');
    }
}

// Add Project Entry
function addProjectEntry() {
    const container = document.getElementById('projectContainer');
    const newEntry = createProjectEntry();
    container.appendChild(newEntry);
    projectCounter++;
    attachEntryListeners();
    updatePreview();
    saveFormData();
}

// Remove Project Entry
function removeProject(button) {
    const container = document.getElementById('projectContainer');
    if (container.children.length > 1) {
        button.closest('.project-entry').remove();
        updatePreview();
        saveFormData();
    } else {
        alert('You must have at least one project entry.');
    }
}

// Save form data to localStorage
function saveFormData() {
    try {
        const data = collectFormData();
        // Store profile pic separately due to size
        if (profilePicData) {
            data.profilePic = profilePicData;
        }
        localStorage.setItem('resumeBuilderData', JSON.stringify(data));
    } catch (error) {
        console.error('Error saving form data:', error);
        // If data is too large, try storing profile pic separately
        if (error.name === 'QuotaExceededError') {
            const data = collectFormData();
            const profilePic = profilePicData;
            data.profilePic = null;
            localStorage.setItem('resumeBuilderData', JSON.stringify(data));
            if (profilePic) {
                localStorage.setItem('resumeBuilderProfilePic', profilePic);
            }
        }
    }
}

// Load saved form data from localStorage
function loadSavedData() {
    try {
        const savedData = localStorage.getItem('resumeBuilderData');
        if (!savedData) return;
        
        const data = JSON.parse(savedData);
        
        // Load personal details
        if (data.personal) {
            if (data.personal.fullName) document.getElementById('fullName').value = data.personal.fullName;
            if (data.personal.email) document.getElementById('email').value = data.personal.email;
            if (data.personal.phone) document.getElementById('phone').value = data.personal.phone;
            if (data.personal.linkedin) document.getElementById('linkedin').value = data.personal.linkedin;
        }
        
        // Load technical skills
        if (data.technicalSkills) {
            if (data.technicalSkills.languages) document.getElementById('languages').value = data.technicalSkills.languages;
            if (data.technicalSkills.technologies) document.getElementById('technologies').value = data.technicalSkills.technologies;
            if (data.technicalSkills.libraries) document.getElementById('libraries').value = data.technicalSkills.libraries;
            if (data.technicalSkills.csFundamentals) document.getElementById('csFundamentals').value = data.technicalSkills.csFundamentals;
        }
        
        // Load education entries
        if (data.education && data.education.length > 0) {
            const educationContainer = document.getElementById('educationContainer');
            educationContainer.innerHTML = '';
            data.education.forEach((edu) => {
                const newEntry = createEducationEntry();
                const inputs = newEntry.querySelectorAll('input');
                inputs[0].value = edu.institution || '';
                inputs[1].value = edu.degree || '';
                inputs[2].value = edu.year || '';
                inputs[3].value = edu.location || '';
                educationContainer.appendChild(newEntry);
            });
        }
        
        // Load experience entries
        if (data.experience && data.experience.length > 0) {
            const experienceContainer = document.getElementById('experienceContainer');
            experienceContainer.innerHTML = '';
            data.experience.forEach((exp) => {
                const newEntry = createExperienceEntry();
                const inputs = newEntry.querySelectorAll('input');
                const textarea = newEntry.querySelector('textarea');
                inputs[0].value = exp.company || '';
                inputs[1].value = exp.role || '';
                inputs[2].value = exp.duration || '';
                inputs[3].value = exp.location || '';
                textarea.value = exp.responsibilities || '';
                experienceContainer.appendChild(newEntry);
            });
        }
        
        // Load project entries
        if (data.projects && data.projects.length > 0) {
            const projectContainer = document.getElementById('projectContainer');
            projectContainer.innerHTML = '';
            data.projects.forEach((proj) => {
                const newEntry = createProjectEntry();
                const inputs = newEntry.querySelectorAll('input');
                const textarea = newEntry.querySelector('textarea');
                inputs[0].value = proj.projectName || '';
                inputs[1].value = proj.projectTech || '';
                textarea.value = proj.projectDetails || '';
                projectContainer.appendChild(newEntry);
            });
        }
        
        // Load achievements
        if (data.achievements) {
            document.getElementById('achievements').value = data.achievements;
        }
        
        // Load coding profiles
        if (data.codingProfiles) {
            document.getElementById('codingProfiles').value = data.codingProfiles;
        }
        
        // Load profile picture
        if (data.profilePic) {
            profilePicData = data.profilePic;
            updateProfilePicDisplay();
        } else {
            // Try loading from separate storage
            const savedPic = localStorage.getItem('resumeBuilderProfilePic');
            if (savedPic) {
                profilePicData = savedPic;
                updateProfilePicDisplay();
            }
        }
        
        // Reattach listeners after loading
        attachEntryListeners();
        
    } catch (error) {
        console.error('Error loading saved data:', error);
    }
}

// Collect Form Data
function collectFormData() {
    const formData = {
        personal: {
            fullName: document.getElementById('fullName').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            linkedin: document.getElementById('linkedin').value
        },
        technicalSkills: {
            languages: document.getElementById('languages').value,
            technologies: document.getElementById('technologies').value,
            libraries: document.getElementById('libraries').value,
            csFundamentals: document.getElementById('csFundamentals').value
        },
        education: [],
        experience: [],
        projects: [],
        achievements: document.getElementById('achievements').value,
        codingProfiles: document.getElementById('codingProfiles').value
    };
    
    // Collect education entries
    const educationEntries = document.querySelectorAll('.education-entry');
    educationEntries.forEach(entry => {
        const inputs = entry.querySelectorAll('input');
        formData.education.push({
            institution: inputs[0].value,
            degree: inputs[1].value,
            year: inputs[2].value,
            location: inputs[3].value
        });
    });
    
    // Collect experience entries
    const experienceEntries = document.querySelectorAll('.experience-entry');
    experienceEntries.forEach(entry => {
        const inputs = entry.querySelectorAll('input');
        const textarea = entry.querySelector('textarea');
        formData.experience.push({
            company: inputs[0].value,
            role: inputs[1].value,
            duration: inputs[2].value,
            location: inputs[3].value,
            responsibilities: textarea.value
        });
    });
    
    // Collect project entries
    const projectEntries = document.querySelectorAll('.project-entry');
    projectEntries.forEach(entry => {
        const inputs = entry.querySelectorAll('input');
        const textarea = entry.querySelector('textarea');
        formData.projects.push({
            projectName: inputs[0].value,
            projectTech: inputs[1].value,
            projectDetails: textarea.value
        });
    });
    
    return formData;
}

// Update Preview (Live - matches exact image format)
function updatePreview() {
    const data = collectFormData();
    const escapeHtml = (text) => {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    };
    
    const previewContent = document.getElementById('previewContent');
    let html = '';
    
    // Header Section - Centered with Profile Picture
    html += '<div style="text-align: center; margin-bottom: 15px; border-bottom: 1px solid #000; padding-bottom: 10px;">';
    
    // Profile Picture (if exists)
    if (profilePicData && profilePicData.trim() !== '' && profilePicData.startsWith('data:image')) {
        html += `<div style="margin-bottom: 10px;"><img src="${profilePicData}" alt="Profile" style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover; border: 2px solid #000; display: inline-block;" onerror="this.style.display='none'"></div>`;
    }
    
    html += `<div style="font-size: 24px; font-weight: bold; margin-bottom: 8px;">${escapeHtml(data.personal.fullName || 'Your Name')}</div>`;
    html += '<div style="font-size: 12px;">';
    if (data.personal.phone) html += `${escapeHtml(data.personal.phone)}`;
    if (data.personal.email) html += `, <u>${escapeHtml(data.personal.email)}</u>`;
    if (data.personal.linkedin) html += `, <u>${escapeHtml(data.personal.linkedin)}</u>`;
    html += '</div>';
    html += '</div>';
    
    // Technical Skills Section
    html += '<div style="margin-bottom: 15px;">';
    html += '<div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 2px;">Technical Skills</div>';
    if (data.technicalSkills.languages) {
        html += `<div style="margin-bottom: 5px;"><strong>Languages:</strong> ${escapeHtml(data.technicalSkills.languages)}</div>`;
    }
    if (data.technicalSkills.technologies) {
        html += `<div style="margin-bottom: 5px;"><strong>Technologies:</strong> ${escapeHtml(data.technicalSkills.technologies)}</div>`;
    }
    if (data.technicalSkills.libraries) {
        html += `<div style="margin-bottom: 5px;"><strong>Libraries:</strong> ${escapeHtml(data.technicalSkills.libraries)}</div>`;
    }
    if (data.technicalSkills.csFundamentals) {
        html += `<div style="margin-bottom: 5px;"><strong>CS-Fundamentals:</strong> ${escapeHtml(data.technicalSkills.csFundamentals)}</div>`;
    }
    html += '</div>';
    
    // Experience Section
    html += '<div style="margin-bottom: 15px;">';
    html += '<div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 2px;">Experience</div>';
    if (data.experience.length > 0) {
        data.experience.forEach(exp => {
            if (exp.company || exp.role) {
                html += '<div style="margin-bottom: 10px;">';
                // Company name (bold) with dates/location right-aligned
                html += '<div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 3px;">';
                html += `<div style="font-weight: bold;">${escapeHtml(exp.company || 'Company')}</div>`;
                html += `<div style="text-align: right;">${escapeHtml(exp.duration || '')}${exp.duration && exp.location ? ', ' : ''}${escapeHtml(exp.location || '')}</div>`;
                html += '</div>';
                // Role in italics
                html += `<div style="font-style: italic; margin-bottom: 5px;">${escapeHtml(exp.role || 'Job Role')}</div>`;
                // Responsibilities as bullet points
                if (exp.responsibilities) {
                    const responsibilities = exp.responsibilities.split('\n').filter(r => r.trim());
                    responsibilities.forEach(resp => {
                        html += `<div style="margin-left: 15px; margin-bottom: 3px;">• ${escapeHtml(resp.trim())}</div>`;
                    });
                }
                html += '</div>';
            }
        });
    }
    html += '</div>';
    
    // Projects Section
    html += '<div style="margin-bottom: 15px;">';
    html += '<div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 2px;">Projects</div>';
    if (data.projects.length > 0) {
        data.projects.forEach(proj => {
            if (proj.projectName) {
                html += '<div style="margin-bottom: 10px;">';
                // Project name | technologies
                html += `<div style="font-weight: bold; margin-bottom: 5px;">${escapeHtml(proj.projectName)}${proj.projectTech ? ` | ${escapeHtml(proj.projectTech)}` : ''}</div>`;
                // Project details as bullet points
                if (proj.projectDetails) {
                    const details = proj.projectDetails.split('\n').filter(d => d.trim());
                    details.forEach(detail => {
                        html += `<div style="margin-left: 15px; margin-bottom: 3px;">• ${escapeHtml(detail.trim())}</div>`;
                    });
                }
                html += '</div>';
            }
        });
    }
    html += '</div>';
    
    // Education Section
    html += '<div style="margin-bottom: 15px;">';
    html += '<div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 2px;">Education</div>';
    if (data.education.length > 0) {
        data.education.forEach(edu => {
            if (edu.institution || edu.degree) {
                html += '<div style="margin-bottom: 10px;">';
                // Institution (bold) with dates/location right-aligned
                html += '<div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 3px;">';
                html += `<div style="font-weight: bold;">${escapeHtml(edu.institution || 'Institution')}</div>`;
                html += `<div style="text-align: right;">${escapeHtml(edu.year || '')}${edu.year && edu.location ? ', ' : ''}${escapeHtml(edu.location || '')}</div>`;
                html += '</div>';
                // Degree on next line
                if (edu.degree) {
                    html += `<div style="margin-bottom: 5px;">${escapeHtml(edu.degree)}</div>`;
                }
                html += '</div>';
            }
        });
    }
    html += '</div>';
    
    // Achievement Section
    if (data.achievements) {
        html += '<div style="margin-bottom: 15px;">';
        html += '<div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 2px;">Achievement</div>';
        const achievements = data.achievements.split('\n').filter(a => a.trim());
        achievements.forEach(achievement => {
            html += `<div style="margin-left: 15px; margin-bottom: 3px;">• ${escapeHtml(achievement.trim())}</div>`;
        });
        html += '</div>';
    }
    
    // Coding Profile Links Section
    if (data.codingProfiles) {
        html += '<div style="margin-bottom: 15px;">';
        html += '<div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; border-bottom: 1px solid #000; padding-bottom: 2px;">Coding Profile Links</div>';
        const profiles = data.codingProfiles.split('\n').filter(p => p.trim());
        profiles.forEach(profile => {
            html += `<div style="margin-left: 15px; margin-bottom: 3px;">• ${escapeHtml(profile.trim())}</div>`;
        });
        html += '</div>';
    }
    
    previewContent.innerHTML = html;
}

// Preview Resume (with validation)
function previewResume() {
    const form = document.getElementById('resumeForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    updatePreview();
    
    const previewSection = document.getElementById('previewSection');
    previewSection.classList.remove('hidden');
    if (window.innerWidth <= 1024) {
        previewSection.classList.add('block');
        previewSection.classList.remove('lg:block');
        previewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
        previewSection.classList.add('lg:block');
    }
    previewSection.classList.add('animate-fade-in');
}

// Close Preview
function closePreview() {
    const previewSection = document.getElementById('previewSection');
    previewSection.classList.add('hidden');
    previewSection.classList.remove('block', 'lg:block');
}

// Clear all form data
function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
        localStorage.removeItem('resumeBuilderData');
        localStorage.removeItem('resumeBuilderProfilePic');
        document.getElementById('resumeForm').reset();
        
        // Clear profile picture
        profilePicData = null;
        updateProfilePicDisplay();
        
        // Reset containers
        document.getElementById('educationContainer').innerHTML = createEducationEntry().outerHTML;
        document.getElementById('experienceContainer').innerHTML = createExperienceEntry().outerHTML;
        document.getElementById('projectContainer').innerHTML = createProjectEntry().outerHTML;
        
        attachEntryListeners();
        updatePreview();
    }
}

// Download PDF
function downloadPDF() {
    const form = document.getElementById('resumeForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const data = collectFormData();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    doc.setFont('helvetica');
    let yPosition = 20;
    const pageWidth = 210;
    const margin = 20;
    const contentWidth = pageWidth - (2 * margin);
    
    // Header - Centered with Profile Picture
    if (profilePicData) {
        try {
            const imgWidth = 30;
            const imgHeight = 30;
            const imgX = (pageWidth - imgWidth) / 2;
            doc.addImage(profilePicData, 'JPEG', imgX, yPosition, imgWidth, imgHeight, undefined, 'FAST');
            yPosition += 35;
        } catch (e) {
            console.error('Error adding image to PDF:', e);
            yPosition += 8;
        }
    } else {
        yPosition += 8;
    }
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(data.personal.fullName || 'Your Name', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 8;
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    let contactText = '';
    if (data.personal.phone) contactText += data.personal.phone;
    if (data.personal.email) contactText += (contactText ? ', ' : '') + data.personal.email;
    if (data.personal.linkedin) contactText += (contactText ? ', ' : '') + data.personal.linkedin;
    doc.text(contactText, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;
    
    // Horizontal line
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 8;
    
    // Technical Skills
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Technical Skills', margin, yPosition);
    yPosition += 6;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    
    if (data.technicalSkills.languages) {
        doc.setFont('helvetica', 'bold');
        doc.text('Languages:', margin, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(data.technicalSkills.languages, margin + 25, yPosition);
        yPosition += 5;
    }
    if (data.technicalSkills.technologies) {
        doc.setFont('helvetica', 'bold');
        doc.text('Technologies:', margin, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(data.technicalSkills.technologies, margin + 30, yPosition);
        yPosition += 5;
    }
    if (data.technicalSkills.libraries) {
        doc.setFont('helvetica', 'bold');
        doc.text('Libraries:', margin, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(data.technicalSkills.libraries, margin + 25, yPosition);
        yPosition += 5;
    }
    if (data.technicalSkills.csFundamentals) {
        doc.setFont('helvetica', 'bold');
        doc.text('CS-Fundamentals:', margin, yPosition);
        doc.setFont('helvetica', 'normal');
        doc.text(data.technicalSkills.csFundamentals, margin + 38, yPosition);
        yPosition += 5;
    }
    yPosition += 5;
    
    // Experience
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Experience', margin, yPosition);
    yPosition += 6;
    doc.setFontSize(9);
    
    data.experience.forEach(exp => {
        if (yPosition > 270) {
            doc.addPage();
            yPosition = 20;
        }
        
        // Company and dates/location
        doc.setFont('helvetica', 'bold');
        const companyText = exp.company || 'Company';
        const dateLocation = `${exp.duration || ''}${exp.duration && exp.location ? ', ' : ''}${exp.location || ''}`;
        doc.text(companyText, margin, yPosition);
        if (dateLocation) {
            doc.setFont('helvetica', 'normal');
            doc.text(dateLocation, pageWidth - margin, yPosition, { align: 'right' });
        }
        yPosition += 5;
        
        // Role in italic
        doc.setFont('helvetica', 'italic');
        doc.text(exp.role || 'Job Role', margin, yPosition);
        yPosition += 5;
        
        // Responsibilities
        if (exp.responsibilities) {
            const responsibilities = exp.responsibilities.split('\n').filter(r => r.trim());
            responsibilities.forEach(resp => {
                if (yPosition > 270) {
                    doc.addPage();
                    yPosition = 20;
                }
                doc.setFont('helvetica', 'normal');
                doc.text(`• ${resp.trim()}`, margin + 5, yPosition);
                yPosition += 4;
            });
        }
        yPosition += 3;
    });
    
    // Projects
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Projects', margin, yPosition);
    yPosition += 6;
    doc.setFontSize(9);
    
    data.projects.forEach(proj => {
        if (yPosition > 270) {
            doc.addPage();
            yPosition = 20;
        }
        
        doc.setFont('helvetica', 'bold');
        const projectText = proj.projectName + (proj.projectTech ? ` | ${proj.projectTech}` : '');
        doc.text(projectText, margin, yPosition);
        yPosition += 5;
        
        if (proj.projectDetails) {
            const details = proj.projectDetails.split('\n').filter(d => d.trim());
            details.forEach(detail => {
                if (yPosition > 270) {
                    doc.addPage();
                    yPosition = 20;
                }
                doc.setFont('helvetica', 'normal');
                doc.text(`• ${detail.trim()}`, margin + 5, yPosition);
                yPosition += 4;
            });
        }
        yPosition += 3;
    });
    
    // Education
    if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Education', margin, yPosition);
    yPosition += 6;
    doc.setFontSize(9);
    
    data.education.forEach(edu => {
        if (yPosition > 270) {
            doc.addPage();
            yPosition = 20;
        }
        
        doc.setFont('helvetica', 'bold');
        doc.text(edu.institution || 'Institution', margin, yPosition);
        const eduDateLocation = `${edu.year || ''}${edu.year && edu.location ? ', ' : ''}${edu.location || ''}`;
        if (eduDateLocation) {
            doc.setFont('helvetica', 'normal');
            doc.text(eduDateLocation, pageWidth - margin, yPosition, { align: 'right' });
        }
        yPosition += 5;
        
        if (edu.degree) {
            doc.setFont('helvetica', 'normal');
            doc.text(edu.degree, margin, yPosition);
            yPosition += 5;
        }
        yPosition += 3;
    });
    
    // Achievements
    if (data.achievements) {
        if (yPosition > 250) {
            doc.addPage();
            yPosition = 20;
        }
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('Achievement', margin, yPosition);
        yPosition += 6;
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        
        const achievements = data.achievements.split('\n').filter(a => a.trim());
        achievements.forEach(achievement => {
            if (yPosition > 270) {
                doc.addPage();
                yPosition = 20;
            }
            doc.text(`• ${achievement.trim()}`, margin + 5, yPosition);
            yPosition += 4;
        });
    }
    
    // Coding Profile Links
    if (data.codingProfiles) {
        if (yPosition > 250) {
            doc.addPage();
            yPosition = 20;
        }
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('Coding Profile Links', margin, yPosition);
        yPosition += 6;
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        
        const profiles = data.codingProfiles.split('\n').filter(p => p.trim());
        profiles.forEach(profile => {
            if (yPosition > 270) {
                doc.addPage();
                yPosition = 20;
            }
            doc.text(`• ${profile.trim()}`, margin + 5, yPosition);
            yPosition += 4;
        });
    }
    
    doc.save(`${data.personal.fullName.replace(/\s+/g, '_')}_Resume.pdf`);
}
