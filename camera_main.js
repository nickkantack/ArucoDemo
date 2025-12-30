
const diffCanvas = document.getElementById("diffCanvas");
const diffCanvasContext = diffCanvas.getContext("2d");
const rawCanvas = document.getElementById("rawCanvas");
const rawCanvasContext = rawCanvas.getContext("2d");

const arucoDetector = new AR.Detector({dictionaryName: "ARUCO_4X4_1000"});

// Configure the camera stream
navigator.mediaDevices.getUserMedia(DESKTOP_CAMERA_CONFIG).then(stream => {

    // Here is one-time setup stuff. We're configuring a "reader" that can
    // execute a function on each frame from the camera as it becomes
    // available
    const track = stream.getVideoTracks()[0];
    const processor = new MediaStreamTrackProcessor({ track });
    const reader = processor.readable.getReader();

    // Here is our recurring function to run each time a frame is received
    function readFrame() {
        reader.read().then(({done, value: frame}) => {

            // If the camera stream dies, stop doing work
            if (done) return;

            // Draw what the camera sees to the upper canvas on the page
            rawCanvasContext.drawImage(frame, 0, 0);

            // Extract out the pixels as numerical data since this is how
            // aruco markers will be detected
            const imageData = rawCanvasContext.getImageData(0, 0, frame.displayWidth, frame.displayHeight)

            // Get an array of detected aruco markers
            const markers = arucoDetector.detect(imageData);

            // Draw a box locating each aruco marker in the second canvas on the page
            markers.forEach(marker => {
                paintAruco(marker);
            });

            // Release the memory where the camera frame is currently stored
            frame.close();
            try {
                // To continuously process camera frames, this method should attempt
                // to call itself again.
                readFrame();
            } catch (e) {
                console.error(`Camera stream crashed: ${e}`);
            }
        });
    }
    readFrame();
});

function paintAruco(marker) {

    // Create a black background
    let mat = new cv.Mat.zeros(diffCanvas.height, diffCanvas.width, cv.CV_8UC1);

    // Convert corners to OpenCV format
    let points = marker.corners.map(p => new cv.Point(p.x, p.y));

    // OpenCV expects an array of point arrays
    let contour = cv.matFromArray(points.length, 1, cv.CV_32SC2, points.flatMap(p => [p.x, p.y]));
    let contours = new cv.MatVector();
    contours.push_back(contour);

    // Fill the aruco marker's corners with white
    cv.fillPoly(mat, contours, new cv.Scalar(255));

    // Draw to canvas
    cv.imshow(diffCanvas, mat);

    // Cleanup
    mat.delete();
    contour.delete();
    contours.delete();
}