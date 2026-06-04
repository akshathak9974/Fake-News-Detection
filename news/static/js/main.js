// Clean and simple JavaScript for enhanced functionality
document.addEventListener('DOMContentLoaded', function() {
    initializeFormHandling();
    initializeAnimations();
    initializeToasts();
    initializeValidation();
});

// Form handling with loading states
function initializeFormHandling() {
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', function() {
            const submitBtn = form.querySelector('button[type="submit"]');
            if (submitBtn) {
                const originalText = submitBtn.innerHTML;
                submitBtn.innerHTML = `
                    <span class="spinner-border spinner-border-sm me-2" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </span>
                    Processing...
                `;
                submitBtn.disabled = true;
                submitBtn.classList.add('loading');
            }
        });
    });
}

// Simple fade-in animations
function initializeAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);
    
    // Add fade-in class to cards and observe them
    document.querySelectorAll('.card, .feature-card').forEach((el, index) => {
        el.classList.add('fade-in');
        el.style.animationDelay = `${index * 0.1}s`;
        observer.observe(el);
    });
}

// Enhanced character counter for textarea
function initializeValidation() {
    const textarea = document.getElementById('news_text');
    if (textarea) {
        const counter = document.createElement('div');
        counter.className = 'mt-2 text-muted small d-flex justify-content-between align-items-center';
        counter.innerHTML = `
            <span>
                <i class="fas fa-edit me-1"></i>
                <span class="count">0</span> characters
            </span>
            <div class="progress" style="width: 150px; height: 4px;">
                <div class="progress-bar bg-primary" style="width: 0%"></div>
            </div>
        `;
        textarea.parentNode.appendChild(counter);

        textarea.addEventListener('input', function() {
            const count = this.value.length;
            const countElement = counter.querySelector('.count');
            const progressBar = counter.querySelector('.progress-bar');
            const maxLength = 5000;
            const percentage = Math.min((count / maxLength) * 100, 100);
            
            countElement.textContent = count;
            progressBar.style.width = percentage + '%';
            
            // Update colors based on length
            if (count < 50) {
                progressBar.className = 'progress-bar bg-warning';
                countElement.parentElement.className = 'text-warning';
            } else if (count > maxLength * 0.8) {
                progressBar.className = 'progress-bar bg-danger';
                countElement.parentElement.className = 'text-danger';
            } else {
                progressBar.className = 'progress-bar bg-success';
                countElement.parentElement.className = 'text-success';
            }
        });
    }

    // Real-time form validation
    document.addEventListener('input', function(e) {
        if (e.target.hasAttribute('required')) {
            const input = e.target;
            if (input.value.trim()) {
                input.classList.remove('is-invalid');
                input.classList.add('is-valid');
            } else {
                input.classList.remove('is-valid');
                input.classList.add('is-invalid');
            }
        }
    });
}

// Toast notifications
function initializeToasts() {
    // Auto-dismiss alerts after 5 seconds
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        setTimeout(() => {
            const bsAlert = bootstrap.Alert.getOrCreateInstance(alert);
            bsAlert.close();
        }, 5000);
    });
}

// Enhanced toast function
function showToast(message, type = 'info', duration = 5000) {
    const toastContainer = document.getElementById('toast-container') || createToastContainer();
    
    const toastId = 'toast-' + Date.now();
    const iconMap = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    
    const toast = document.createElement('div');
    toast.id = toastId;
    toast.className = 'toast';
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
        <div class="toast-header">
            <i class="fas fa-${iconMap[type] || 'info-circle'} text-${type === 'error' ? 'danger' : type} me-2"></i>
            <strong class="me-auto">Notification</strong>
            <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
        </div>
        <div class="toast-body">
            ${message}
        </div>
    `;
    
    toastContainer.appendChild(toast);
    const bsToast = new bootstrap.Toast(toast, { delay: duration });
    bsToast.show();
    
    toast.addEventListener('hidden.bs.toast', () => {
        toast.remove();
    });
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '1055';
    document.body.appendChild(container);
    return container;
}

// Copy results function
function copyResults(predictionText, result, confidence) {
    const textToCopy = `
Fake News Detection Result
========================
Article: ${predictionText.substring(0, 100)}...
Prediction: ${result}
Confidence: ${confidence}%
Generated by Fake News Detector
    `;
    
    navigator.clipboard.writeText(textToCopy).then(() => {
        showToast('Results copied to clipboard!', 'success');
    }).catch(() => {
        showToast('Failed to copy results', 'error');
    });
}

// Smooth scrolling for anchor links
document.addEventListener('click', function(e) {
    if (e.target.matches('a[href^="#"]')) {
        e.preventDefault();
        const target = document.querySelector(e.target.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    }
});

// Add button hover effects
document.addEventListener('mouseover', function(e) {
    if (e.target.classList.contains('btn')) {
        e.target.style.transform = 'translateY(-2px)';
    }
});

document.addEventListener('mouseout', function(e) {
    if (e.target.classList.contains('btn')) {
        e.target.style.transform = 'translateY(0)';
    }
});